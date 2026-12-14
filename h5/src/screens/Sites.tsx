import { useNavigate } from 'react-router-dom'
import Banner from '../components/Banner'
import SiteCard from '../components/SiteCard'
import { SITES } from '../lib/data'
import type { Site } from '../lib/types'

/** 屏 5：站点推荐卡（5 个 mock 站点） */
export default function Sites() {
  const navigate = useNavigate()
  const book = (site: Site) => navigate(`/booking?site=${encodeURIComponent(site.id)}`)

  return (
    <div className="page">
      <h1 className="h1">附近可报名站点</h1>
      <p className="p">按距离排序，共 {SITES.length} 个站点。数据为合成演示数据。</p>

      <Banner tone="info" testId="sites-notice">
        以下站点名称、距离、在招人数均为演示数据，不对应任何真实门店。
      </Banner>

      <div className="stack" data-testid="site-list">
        {SITES.map((site) => (
          <SiteCard key={site.id} site={site} onBook={book} />
        ))}
      </div>

      <button type="button" className="btn btn--quiet" onClick={() => navigate('/me')} data-testid="sites-to-me">
        查看我的信息
      </button>
    </div>
  )
}
