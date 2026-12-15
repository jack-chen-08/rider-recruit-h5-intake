import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Banner from '../components/Banner'
import ChatBubble from '../components/ChatBubble'
import FieldChips from '../components/FieldChips'
import PhoneBind from '../components/PhoneBind'
import PolicyCard from '../components/PolicyCard'
import ProgressBar from '../components/ProgressBar'
import QuickReplies from '../components/QuickReplies'
import SectionCard from '../components/SectionCard'
import { POLICY_ITEMS } from '../lib/data'
import { looksLikePhone, scrubPhones } from '../lib/mask'
import { flush, sendText, subscribeQueue } from '../lib/queue'
import { ensureSession } from '../lib/session'
import { K, lsGet, lsGetJSON, lsSetJSON } from '../lib/storage'
import type { MessageOut, Progress } from '../lib/types'

interface Bubble {
  id: string
  role: 'user' | 'assistant'
  text: string
  status?: 'pending' | 'sent' | 'error'
}

const EMPTY_PROGRESS: Progress = { done: 0, total: 7, fields: [] }

/** 屏 3：对话页。7 项信息逐条收集，进度 x/7 + 已收集字段可视化。 */
export default function Chat() {
  const navigate = useNavigate()
  const [bubbles, setBubbles] = useState<Bubble[]>([
    {
      id: 'greet',
      role: 'assistant',
      text: '您好，我是报名助手。7 个问题，收满就帮您推荐附近站点。先从称呼开始吧～',
    },
  ])
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS)
  const [quick, setQuick] = useState<string[]>([])
  const [input, setInput] = useState('')
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false)
  const [queued, setQueued] = useState(0)
  const [initError, setInitError] = useState(false)
  const [phoneMask, setPhoneMask] = useState<string | null>(lsGet(K.phoneMask))
  const [notice, setNotice] = useState('')
  const [voiceNote, setVoiceNote] = useState('')
  const sidRef = useRef<string | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const sentTexts = useRef(new Map<string, string>())

  const applyAck = (payload: MessageOut) => {
    setProgress(payload.progress)
    setQuick(payload.quick_replies ?? [])
  }

  /** 把服务端确认过的槽位值留在本机，供「我的信息」查看/更正/导出使用 */
  const persistProfile = (payload: MessageOut, text: string) => {
    const stored = lsGetJSON<{ values?: Record<string, string> }>(K.profile, {})
    const values: Record<string, string> = { ...(stored.values ?? {}) }
    for (const a of payload.actions) {
      if (a.type === 'slot_filled' && a.field) values[a.field] = text
    }
    lsSetJSON(K.profile, { ...stored, values, progress: payload.progress, updated_at: Date.now() })
  }

  useEffect(() => {
    let alive = true

    const unsub = subscribeQueue((evt) => {
      if (!alive) return
      if (evt.type === 'queued') {
        sentTexts.current.set(evt.clientMsgId, evt.text)
        setBubbles((prev) =>
          prev.some((b) => b.id === evt.clientMsgId)
            ? prev
            : [...prev, { id: evt.clientMsgId, role: 'user', text: evt.text, status: 'pending' }],
        )
        return
      }
      if (evt.type === 'ack') {
        setBubbles((prev) => {
          const next = prev.map((b) => (b.id === evt.clientMsgId ? { ...b, status: 'sent' as const } : b))
          const aid = `a_${evt.clientMsgId}`
          if (next.some((b) => b.id === aid)) return next
          return [...next, { id: aid, role: 'assistant', text: evt.res.reply }]
        })
        applyAck(evt.res)
        persistProfile(evt.res, sentTexts.current.get(evt.clientMsgId) ?? '')
        setQueued(0)
        setOffline(false)
        return
      }
      if (evt.type === 'offline') {
        setOffline(true)
        setQueued(evt.queued)
        return
      }
      if (evt.type === 'error') {
        setBubbles((prev) =>
          prev.map((b) => (b.id === evt.clientMsgId ? { ...b, status: 'error' as const } : b)),
        )
        setNotice(`发送失败：${evt.message}`)
      }
    })

    const onOnline = () => {
      setOffline(false)
      if (sidRef.current) void flush(sidRef.current)
    }
    const onOffline = () => setOffline(true)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)

    void (async () => {
      const id = await ensureSession()
      if (!alive) return
      if (id) {
        sidRef.current = id
        setInitError(false)
        await flush(id) // 页面重进时先重放上次未送达的消息
      } else {
        setInitError(true)
      }
    })()

    return () => {
      alive = false
      unsub()
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [bubbles.length])

  const submit = async (raw: string) => {
    const text = raw.trim()
    if (!text) return
    if (looksLikePhone(text)) {
      setNotice('手机号不会进入对话记录，请用下方「绑定手机号」提交，只保存掩码。')
      return
    }
    if (!sidRef.current) {
      const id = await ensureSession()
      if (!id) {
        setInitError(true)
        setNotice('暂时无法建立会话（网络不可用），请稍后重试。')
        return
      }
      sidRef.current = id
    }
    setInput('')
    setNotice('')
    await sendText(sidRef.current, scrubPhones(text))
  }

  /** 语音输入：浏览器支持 Web Speech 就转文字填进输入框；不支持/失败回退为文字输入，不阻断。 */
  const startVoice = () => {
    type Rec = {
      lang: string
      interimResults: boolean
      maxAlternatives: number
      onresult: (e: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void
      onerror: () => void
      onend: () => void
      start: () => void
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => Rec
      webkitSpeechRecognition?: new () => Rec
    }
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!SR) {
      setVoiceNote('当前环境不支持语音识别，已回退为文字输入，请直接在输入框里打字。')
      return
    }
    try {
      const rec = new SR()
      rec.lang = 'zh-CN'
      rec.interimResults = false
      rec.maxAlternatives = 1
      rec.onresult = (e) => {
        const text = e.results?.[0]?.[0]?.transcript ?? ''
        if (text) setInput((prev) => (prev ? `${prev} ${text}` : text))
        setVoiceNote('语音已转文字，请确认后点「发送」。')
      }
      rec.onerror = () => setVoiceNote('语音识别失败，已回退为文字输入，请在输入框里打字。')
      rec.onend = () => undefined
      rec.start()
      setVoiceNote('正在听…请说话（识别结果会填进输入框）。')
    } catch {
      setVoiceNote('语音识别不可用，已回退为文字输入，请在输入框里打字。')
    }
  }

  const done = progress.done >= progress.total && progress.total > 0

  return (
    <div className="page" style={{ paddingBottom: 0 }}>
      <SectionCard testId="chat-header">
        <ProgressBar done={progress.done} total={progress.total} />
        <div style={{ marginTop: '0.5rem' }}>
          <FieldChips collected={progress.fields} />
        </div>
      </SectionCard>

      {offline ? (
        <Banner tone="warn" testId="offline-banner">
          网络已断开{queued > 0 ? ` · ${queued} 条消息待发送` : ''}：消息已存入本地队列，恢复后按顺序自动重发。
        </Banner>
      ) : null}
      {initError ? (
        <Banner tone="warn" testId="session-error">
          会话建立失败，请检查网络后重试。
        </Banner>
      ) : null}
      {notice ? (
        <Banner tone="info" testId="chat-notice">
          {notice}
        </Banner>
      ) : null}

      <div className="chat-list" ref={listRef} data-testid="chat-list">
        {bubbles.map((b) => (
          <ChatBubble
            key={b.id}
            role={b.role}
            text={b.text}
            status={b.status}
            testId={b.role === 'user' ? 'bubble-user' : 'bubble-assistant'}
          />
        ))}
      </div>

      {done ? (
        <>
          <SectionCard title="下一步" testId="chat-actions">
            <div className="stack">
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => navigate('/policy')}
                data-testid="goto-policy"
              >
                看政策问答（带出处）
              </button>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => navigate('/sites')}
                data-testid="goto-sites"
              >
                看附近 5 个站点
              </button>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => navigate('/booking')}
                data-testid="goto-booking"
              >
                去预约面试时段
              </button>
            </div>
          </SectionCard>
          <PolicyCard item={POLICY_ITEMS[0]} />
          <SectionCard title="留下联系方式（可选）" testId="chat-phone">
            <PhoneBind currentMask={phoneMask} onBound={setPhoneMask} />
          </SectionCard>
        </>
      ) : null}

      <div className="composer">
        <QuickReplies options={quick} onPick={submit} />
        <div className="composer__row">
          <input
            className="input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void submit(input)
            }}
            placeholder={done ? '已收满 7/7，可继续提问' : '输入回答…'}
            data-testid="chat-input"
            aria-label="输入回答"
          />
          <button
            type="button"
            className="btn"
            onClick={startVoice}
            data-testid="chat-voice"
            aria-label="语音输入"
          >
            🎤 语音
          </button>
          <button type="button" className="btn" onClick={() => void submit(input)} data-testid="chat-send">
            发送
          </button>
        </div>
        {voiceNote ? (
          <p className="hint" data-testid="chat-voice-note">
            {voiceNote}
          </p>
        ) : null}
      </div>
    </div>
  )
}
