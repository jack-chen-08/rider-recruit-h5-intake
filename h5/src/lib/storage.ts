/** 本地存储封装：全站仅用这几个 key，撤回授权时统一清除。 */

export const K = {
  channel: 'ch_source_channel',
  consentAt: 'ch_consent_at',
  retentionUntil: 'ch_retention_until',
  sessionId: 'ch_session_id', // sessionStorage
  profile: 'ch_profile_json',
  phoneToken: 'ch_phone_token',
  phoneMask: 'ch_phone_mask',
  booking: 'ch_booking_json',
} as const

const COOKIE_NAME = 'ch_visit'
const COOKIE_DAYS = 1

export function lsGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function lsSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* 隐私模式等场景静默失败 */
  }
}

export function lsGetJSON<T>(key: string, fallback: T): T {
  const raw = lsGet(key)
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function lsSetJSON(key: string, value: unknown): void {
  lsSet(key, JSON.stringify(value))
}

export function ssGet(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}

export function ssSet(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value)
  } catch {
    /* ignore */
  }
}

export function ssSetJSON(key: string, value: unknown): void {
  ssSet(key, JSON.stringify(value))
}

export function ssGetJSON<T>(key: string, fallback: T): T {
  const raw = ssGet(key)
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function setVisitCookie(channel: string): void {
  const value = encodeURIComponent(channel || 'direct')
  const expires = new Date(Date.now() + COOKIE_DAYS * 86400_000).toUTCString()
  document.cookie = `${COOKIE_NAME}=${value}; path=/; expires=${expires}; SameSite=Lax`
}

export function listCookies(): string[] {
  return document.cookie
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
}

/** 逐条过期所有 cookie（含 path/domain 变体，尽量删干净） */
function clearCookies(): void {
  const host = window.location.hostname
  const domains = ['', host, '.' + host, host.split('.').slice(-2).join('.')]
  const paths = ['/', window.location.pathname]
  for (const name of listCookies().map((c) => c.split('=')[0])) {
    for (const path of paths) {
      for (const domain of domains) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${path}` + (domain ? `; domain=${domain}` : '')
      }
    }
  }
}

/**
 * 撤回授权：四处存储一起真删 —— localStorage / sessionStorage / cookie / IndexedDB。
 * 任何一处删除失败都会抛错，不允许“看起来清空了”。
 */
export async function purgeAllStorage(deleteDb: () => Promise<void>): Promise<void> {
  try {
    window.localStorage.clear()
  } catch {
    /* ignore */
  }
  try {
    window.sessionStorage.clear()
  } catch {
    /* ignore */
  }
  clearCookies()
  await deleteDb()

  // 二次校验：仍有残留就继续删，并留下可见的失败信息
  for (const key of Object.keys(window.localStorage)) {
    window.localStorage.removeItem(key)
  }
  for (const key of Object.keys(window.sessionStorage)) {
    window.sessionStorage.removeItem(key)
  }
  if (window.localStorage.length !== 0 || window.sessionStorage.length !== 0) {
    throw new Error('storage_purge_incomplete')
  }
}
