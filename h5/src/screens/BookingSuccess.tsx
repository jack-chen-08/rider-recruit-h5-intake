import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Banner from '../components/Banner'
import SectionCard from '../components/SectionCard'
import { SITES } from '../lib/data'
import { K, ssGetJSON, ssSetJSON } from '../lib/storage'
import type { Booking as BookingType } from '../lib/types'

/** 演示用站长虚拟号（合成号码，不是真实号码，也不会真实外呼） */
const DEMO_VIRTUAL_NO = '95123801'
const DEMO_VIRTUAL_SHOW = '951-238-01'

/** 到站须知（结果页直接可读，不跳页） */
const ARRIVAL_NOTICE = [
  '请提前 10 分钟到站，出示预约号（或本页截图）登记。',
  '携带本人身份证原件与可正常使用的电动车（如需站点提供车辆，到站前拨站长虚拟号确认）。',
  '到站后按站长指引完成信息核验；如需改约或取消，请至少在时段开始前 2 小时操作。',
  '本页为演示环境，日程与号码均为合成数据，不会真实外呼。',
]

/** 结果页：预约成功 */
export default function BookingSuccess() {
  const navigate = useNavigate()
  const [booking, setBooking] = useState<BookingType | null>(() =>
    ssGetJSON<BookingType | null>(K.booking, null),
  )
  const [notice, setNotice] = useState('')
  const site = SITES.find((s) => s.name === booking?.site_name) ?? SITES[0]
  const cancelled = booking?.status === 'cancelled'

  const cancel = () => {
    if (!booking) return
    const next: BookingType = { ...booking, status: 'cancelled' }
    ssSetJSON(K.booking, next)
    setBooking(next)
    setNotice('预约已取消（演示环境仅改本地状态，不会真实通知站点）。')
  }

  const reschedule = () => {
    navigate(`/booking?site=${site.id}`)
  }

  return (
    <div className="page">
      <h1 className="h1" data-testid="result-title">
        {cancelled ? '预约已取消' : '预约已提交 ✅'}
      </h1>
      <p className="p">站点会在 1 个工作日内联系您确认（演示环境不会真实外呼）。</p>

      {notice ? (
        <Banner tone="info" testId="result-notice">
          {notice}
        </Banner>
      ) : null}

      <SectionCard title="预约详情" testId="result-card">
        <div className="kv">
          <span className="kv__k">预约号</span>
          <span className="kv__v" data-testid="booking-id">
            {booking?.booking_id ?? 'bk_demo_pending'}
          </span>
        </div>
        <div className="kv">
          <span className="kv__k">站点</span>
          <span className="kv__v" data-testid="result-site">
            {booking?.site_name ?? '示例站点'}
          </span>
        </div>
        <div className="kv">
          <span className="kv__k">时段</span>
          <span className="kv__v" data-testid="result-slot">
            {booking?.slot ?? '-'}
          </span>
        </div>
        <div className="kv">
          <span className="kv__k">状态</span>
          <span className="kv__v">
            <span className={cancelled ? 'badge' : 'badge badge--ok'} data-testid="result-status">
              {cancelled ? '已取消' : booking?.status === 'confirmed' ? '已确认' : '待确认'}
            </span>
          </span>
        </div>
      </SectionCard>

      {cancelled ? null : (
        <SectionCard title="到站安排" testId="result-actions">
          <div className="row" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <a
              className="btn"
              href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(`${site.name} 演示站点`)}`}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="result-nav"
            >
              导航到站点
            </a>
            <a className="btn" href={`tel:${DEMO_VIRTUAL_NO}`} data-testid="result-call">
              拨打站长虚拟号 {DEMO_VIRTUAL_SHOW}
            </a>
          </div>
          <p className="hint" data-testid="result-call-note">
            虚拟号仅用于本次沟通，有效期至预约时段后 24 小时；拨打不会暴露您的真实号码。
          </p>
          <div className="row" style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn--quiet" onClick={reschedule} data-testid="result-reschedule">
              改约
            </button>
            <button type="button" className="btn btn--quiet" onClick={cancel} data-testid="result-cancel">
              取消预约
            </button>
          </div>
        </SectionCard>
      )}

      <SectionCard title="到站须知" testId="result-arrival">
        <ul className="list" data-testid="result-arrival-list">
          {ARRIVAL_NOTICE.map((line) => (
            <li key={line} className="list__item">
              {line}
            </li>
          ))}
        </ul>
      </SectionCard>

      <Banner tone="ok" testId="result-note">
        小提示：到岗前请确认车辆与证件；如需撤回授权，可在「我的信息」里操作。
      </Banner>

      <button type="button" className="btn" onClick={() => navigate('/me')} data-testid="result-to-me">
        查看我的信息
      </button>
      <button type="button" className="btn btn--quiet" onClick={() => navigate('/chat')}>
        返回对话
      </button>
    </div>
  )
}
