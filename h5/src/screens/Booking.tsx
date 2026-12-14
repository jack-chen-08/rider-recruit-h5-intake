import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Banner from '../components/Banner'
import SectionCard from '../components/SectionCard'
import SlotPicker from '../components/SlotPicker'
import { SITES } from '../lib/data'
import { sendText, subscribeQueue } from '../lib/queue'
import { ensureSession } from '../lib/session'
import { K, ssSetJSON } from '../lib/storage'
import type { Booking } from '../lib/types'

/** 屏 6：预约页。选时段 -> 提交预约（走 messages + actions=booking_confirmed）-> 结果页 */
export default function Booking() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const initial = SITES.find((s) => s.id === params.get('site')) ?? SITES[0]
  const [site, setSite] = useState(initial)
  const [slot, setSlot] = useState(initial.slots[0])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const waitRef = useRef<string | null>(null)
  const doneRef = useRef(false)

  useEffect(() => {
    const unsub = subscribeQueue((evt) => {
      if (evt.type !== 'ack') return
      if (waitRef.current && evt.clientMsgId !== waitRef.current) return
      const act = evt.res.actions.find((a) => a.type === 'booking_confirmed')
      if (!act || !act.booking) return
      if (doneRef.current) return
      doneRef.current = true
      const booking: Booking = act.booking
      ssSetJSON(K.booking, booking)
      navigate('/booking/success')
    })
    return unsub
  }, [navigate])

  const submit = async () => {
    setBusy(true)
    const sid = await ensureSession()
    if (!sid) {
      setMessage('会话建立失败，请检查网络后重试')
      setBusy(false)
      return
    }
    const res = await sendText(sid, `预约 ${site.name} | ${slot}`)
    waitRef.current = res.clientMsgId
    if (!res.delivered) {
      setMessage('当前离线：预约请求已存入本地队列，网络恢复后自动提交。')
    }
    setBusy(false)
  }

  return (
    <div className="page">
      <h1 className="h1">预约面试时段</h1>

      <SectionCard title="选择站点" testId="booking-site">
        <div className="stack">
          {SITES.map((s) => (
            <label key={s.id} className={`slot ${s.id === site.id ? 'slot--on' : ''}`} data-testid="booking-site-option">
              <input
                type="radio"
                name="site"
                checked={s.id === site.id}
                onChange={() => {
                  setSite(s)
                  setSlot(s.slots[0])
                }}
              />
              <span>
                {s.name}
                <span className="muted"> · {s.distance} · 在招 {s.openings}</span>
              </span>
            </label>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="选择时段" testId="booking-slot">
        <SlotPicker slots={site.slots} value={slot} onChange={setSlot} />
      </SectionCard>

      <div className="card" data-testid="booking-summary">
        <div className="kv">
          <span className="kv__k">站点</span>
          <span className="kv__v">{site.name}</span>
        </div>
        <div className="kv">
          <span className="kv__k">时段</span>
          <span className="kv__v" data-testid="booking-slot-value">
            {slot}
          </span>
        </div>
        <div className="kv">
          <span className="kv__k">联系方式</span>
          <span className="kv__v">已绑定（掩码显示）</span>
        </div>
      </div>

      {message ? <Banner tone="warn">{message}</Banner> : null}

      <button type="button" className="btn" onClick={submit} disabled={busy} data-testid="booking-submit">
        {busy ? '提交中…' : '提交预约'}
      </button>
      <p className="muted" style={{ textAlign: 'center' }}>
        提交后由站点在 1 个工作日内确认（演示环境不会产生真实联系）
      </p>
    </div>
  )
}
