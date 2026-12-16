/**
 * IndexedDB 待发队列（outbox）。
 * 发消息前先写这里，再 POST；断网时只入队，恢复后按 ts 顺序重放。
 * client_msg_id 即幂等键，服务端据此去重。
 */

const DB_NAME = 'rider_intake_outbox'
const DB_VERSION = 1
const STORE = 'messages'

export interface OutboxRow {
  client_msg_id: string
  session_id: string
  text: string
  ts: number
  status: 'pending'
}

let handle: IDBDatabase | null = null

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'client_msg_id' })
        store.createIndex('ts', 'ts')
      }
    }
    req.onsuccess = () => {
      handle = req.result
      resolve(req.result)
    }
    req.onerror = () => reject(req.error ?? new Error('idb_open_failed'))
  })
}

async function withStore<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = handle ?? (await openDb())
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('idb_request_failed'))
  })
}

export async function putOutbox(row: OutboxRow): Promise<void> {
  await withStore('readwrite', (s) => s.put(row))
}

export async function removeOutbox(clientMsgId: string): Promise<void> {
  await withStore('readwrite', (s) => s.delete(clientMsgId))
}

export async function pendingOutbox(sessionId?: string): Promise<OutboxRow[]> {
  const rows = await withStore<OutboxRow[]>('readonly', (s) => s.getAll() as IDBRequest<OutboxRow[]>)
  const filtered = sessionId ? rows.filter((r) => r.session_id === sessionId) : rows
  return filtered.sort((a, b) => a.ts - b.ts)
}

export async function outboxCount(): Promise<number> {
  return withStore<number>('readonly', (s) => s.count())
}

/** 关闭连接并删除整个数据库（撤回授权时调用） */
export async function deleteOutboxDb(): Promise<void> {
  if (handle) {
    handle.close()
    handle = null
  }
  await new Promise<void>((resolve, reject) => {
    const req = window.indexedDB.deleteDatabase(DB_NAME)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error ?? new Error('idb_delete_failed'))
    req.onblocked = () => resolve()
  })
}
