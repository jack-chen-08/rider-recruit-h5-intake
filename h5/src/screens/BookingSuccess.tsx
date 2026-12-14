import { useNavigate } from 'react-router-dom'
import Banner from '../components/Banner'
import SectionCard from '../components/SectionCard'
import { K, ssGetJSON } from '../lib/storage'
import type { Booking as BookingType } from '../lib/types'

/** 结果页：预约成功 */
export default function BookingSuccess() {
  const navigate = useNavigate()
  const booking = ssGetJSON<BookingType | null>(K.booking, null)

  return (
    <div className="page">
      <h1 className="h1" data-testid="result-title">
        预约已提交 ✅
      </h1>
      <p className="p">站点会在 1 个工作日内联系您确认（演示环境不会真实外呼）。</p>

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
            <span className="badge badge--ok">{booking?.status === 'confirmed' ? '已确认' : '待确认'}</span>
          </span>
        </div>
      </SectionCard>

      <Banner tone="ok" testId="result-note">
        小提示：到岗前请确认车辆与证件；如需改期，可在「我的信息」撤回授权后重新报名。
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
