import { useNavigate } from 'react-router-dom'
import Banner from '../components/Banner'
import PolicyCard from '../components/PolicyCard'
import { POLICY_ITEMS } from '../lib/data'

/** 屏 4：政策问答卡。每条回答都带「出处」+ 免责声明。 */
export default function Policy() {
  const navigate = useNavigate()
  return (
    <div className="page">
      <h1 className="h1">政策问答</h1>
      <p className="p">以下回答均由 AI 依据招募政策整理，每条都标注了出处，方便您核对。</p>

      <Banner tone="warn" testId="policy-disclaimer">
        免责声明：AI 生成内容仅供参考，不构成劳动/用工承诺；最终以站点面谈与书面协议为准。本页为演示数据。
      </Banner>

      <div className="stack">
        {POLICY_ITEMS.map((item, i) => (
          <PolicyCard key={item.q} item={item} index={i} />
        ))}
      </div>

      <div className="card" data-testid="policy-rights">
        <div className="h2">数据与您有关的说明</div>
        <ul className="list">
          <li>保存期限：自同意起 90 天，到期自动删除</li>
          <li>手机号仅以 138****8000 掩码形式展示，明文不落库</li>
          <li>可查看 / 更正 / 下载副本 / 撤回授权</li>
        </ul>
      </div>

      <button type="button" className="btn" onClick={() => navigate('/sites')} data-testid="policy-next">
        看附近站点
      </button>
      <button type="button" className="btn btn--quiet" onClick={() => navigate('/chat')}>
        返回对话
      </button>
    </div>
  )
}
