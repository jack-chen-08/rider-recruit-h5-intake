import type { Booking, MessageOut } from './types'

export const API_BASE = '/api/v1'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(API_BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    let detail = res.statusText
    try {
      const data = (await res.json()) as { detail?: unknown }
      if (data && data.detail) detail = String(data.detail)
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, detail)
  }
  return (await res.json()) as T
}

export interface SessionCreated {
  session_id: string
  retention_until: string
  server_time: number
}

export function createSession(): Promise<SessionCreated> {
  return post<SessionCreated>('/agent/sessions', {})
}

export function postMessage(
  sessionId: string,
  payload: { text: string; client_msg_id: string },
): Promise<MessageOut> {
  return post<MessageOut>(`/agent/sessions/${encodeURIComponent(sessionId)}/messages`, payload)
}

export function tokenize(type: string, value: string): Promise<{ token: string; type: string; masked: string }> {
  return post('/vault/tokenize', { type, value })
}

export function detokenize(token: string, reason: string): Promise<{ value: string; type: string; reason: string }> {
  return post('/vault/detokenize', { token, reason })
}

export type { Booking }
