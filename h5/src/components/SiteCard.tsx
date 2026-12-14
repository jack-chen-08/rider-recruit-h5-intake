import type { Site } from '../lib/types'

export interface SiteCardProps {
  site: Site
  onBook: (site: Site) => void
}

/** 站点推荐卡：名称 / 距离 / 在招人数 / 可约时段。全部为合成数据 */
export default function SiteCard({ site, onBook }: SiteCardProps) {
  return (
    <article className="site" data-testid="site-card" data-site-id={site.id}>
      <div className="row row--between">
        <span className="site__name" data-testid="site-name">
          {site.name}
        </span>
        <span className="badge badge--ok">在招 {site.openings} 人</span>
      </div>
      <div className="site__meta">
        <span data-testid="site-distance">距离 {site.distance}</span>
        <span>·</span>
        <span data-testid="site-openings">空缺 {site.openings}</span>
      </div>
      <div className="site__slots" data-testid="site-slots">
        可约时段：{site.slots.join(' / ')}
      </div>
      <button
        type="button"
        className="btn btn--ghost btn--sm"
        data-testid="site-book"
        onClick={() => onBook(site)}
        style={{ width: '100%' }}
      >
        预约此站点
      </button>
    </article>
  )
}
