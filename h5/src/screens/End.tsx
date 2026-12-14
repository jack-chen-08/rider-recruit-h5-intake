import { useNavigate } from 'react-router-dom'
import SectionCard from '../components/SectionCard'

/** 结束页：撤回授权后落地。本页不写任何存储，保证撤回结果为“真删空”。 */
export default function End() {
  const navigate = useNavigate()
  return (
    <div className="page">
      <h1 className="h1" data-testid="end-title">
        授权已撤回，数据已删除
      </h1>
      <p className="p">本次服务已结束。我们不会再保留您的报名信息，也不会再联系您。</p>

      <SectionCard title="已清除" testId="end-cleared">
        <ul className="list">
          <li>localStorage：全部键值</li>
          <li>sessionStorage：会话 id 与临时状态</li>
          <li>cookie：ch_visit 等全部 cookie</li>
          <li>IndexedDB：待发送消息队列（整库删除）</li>
        </ul>
      </SectionCard>

      <div className="card">
        <p className="p">如需重新报名，可以回到首页重新开始；也可以直接去线下门店。</p>
      </div>

      <button type="button" className="btn btn--quiet" onClick={() => navigate('/', { replace: true })} data-testid="end-home">
        返回首页
      </button>
      <div className="footer-note">演示数据 · 无真实个人信息</div>
    </div>
  )
}
