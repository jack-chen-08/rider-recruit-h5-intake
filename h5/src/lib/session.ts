import { createSession } from './api'
import { K, lsSet, ssGet, ssSet } from './storage'

let inflight: Promise<string | null> | null = null

/**
 * 会话 id 只存 sessionStorage（关标签页即失效），不使用任何 GET 会话接口。
 * 断网创建失败时返回 null，调用方负责提示并允许重试。
 */
export async function ensureSession(): Promise<string | null> {
  const existing = ssGet(K.sessionId)
  if (existing) return existing
  if (!inflight) {
    inflight = createSession()
      .then((res) => {
        ssSet(K.sessionId, res.session_id)
        lsSet(K.retentionUntil, res.retention_until)
        return res.session_id
      })
      .catch(() => null)
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}
