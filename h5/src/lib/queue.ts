/**
 * 消息发送队列：先落 IndexedDB，再 POST。
 * 断网 -> 只入队并标记待发送；online 事件或页面重新进入时按顺序重放。
 * 服务端按 client_msg_id 幂等去重，重放不会重复入账。
 */
import { ApiError, postMessage } from './api'
import * as db from './db'
import type { MessageOut } from './types'

export type QueueEvent =
  | { type: 'queued'; clientMsgId: string; text: string }
  | { type: 'ack'; clientMsgId: string; res: MessageOut }
  | { type: 'offline'; queued: number }
  | { type: 'error'; clientMsgId: string; message: string }

const listeners = new Set<(e: QueueEvent) => void>()

export function subscribeQueue(fn: (e: QueueEvent) => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function emit(e: QueueEvent): void {
  for (const fn of Array.from(listeners)) fn(e)
}

export function newClientMsgId(): string {
  const c = globalThis.crypto
  if (c && typeof c.randomUUID === 'function') return c.randomUUID()
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

let flushing = false

/** 入队 + 尝试立即发送；返回幂等键与是否已确认送达 */
export async function sendText(
  sessionId: string,
  text: string,
): Promise<{ clientMsgId: string; delivered: boolean }> {
  const clientMsgId = newClientMsgId()
  await db.putOutbox({
    client_msg_id: clientMsgId,
    session_id: sessionId,
    text,
    ts: Date.now() + Math.random() / 1000, // 同毫秒内也保持 FIFO
    status: 'pending',
  })
  emit({ type: 'queued', clientMsgId, text })
  await flush(sessionId)
  const stillPending = (await db.pendingOutbox(sessionId)).some((r) => r.client_msg_id === clientMsgId)
  return { clientMsgId, delivered: !stillPending }
}

/** 按 ts 顺序重放队列；遇到网络错误即停止并保留剩余消息 */
export async function flush(sessionId: string): Promise<void> {
  if (flushing) return
  flushing = true
  try {
    const rows = await db.pendingOutbox(sessionId)
    for (const row of rows) {
      if (isOffline()) {
        emit({ type: 'offline', queued: rows.length })
        return
      }
      try {
        const res = await postMessage(sessionId, { text: row.text, client_msg_id: row.client_msg_id })
        await db.removeOutbox(row.client_msg_id)
        emit({ type: 'ack', clientMsgId: row.client_msg_id, res })
      } catch (err) {
        if (err instanceof ApiError && err.status >= 400 && err.status < 500 && err.status !== 429) {
          // 业务性错误：消息不会被服务端接受，移出队列并明确告知
          await db.removeOutbox(row.client_msg_id)
          emit({ type: 'error', clientMsgId: row.client_msg_id, message: err.message })
          continue
        }
        // 网络层错误：保留，等待重连
        emit({ type: 'offline', queued: rows.length })
        return
      }
    }
  } finally {
    flushing = false
  }
}

export async function pendingCount(sessionId?: string): Promise<number> {
  return (await db.pendingOutbox(sessionId)).length
}
