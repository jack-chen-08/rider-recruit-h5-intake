export interface PolicyItem {
  q: string
  a: string
  source: string
}

export interface PolicyCardProps {
  item: PolicyItem
  index?: number
}

/** 政策问答卡：答案必须带「出处」标签 + 免责声明 */
export default function PolicyCard({ item, index = 0 }: PolicyCardProps) {
  return (
    <article className="qa" data-testid="policy-card" data-index={index}>
      <p className="qa__q">{item.q}</p>
      <p className="qa__a">{item.a}</p>
      <div className="qa__foot">
        <span className="src" data-testid="source-tag">
          出处：{item.source}
        </span>
        <span className="muted">AI 归纳，仅供参考</span>
      </div>
    </article>
  )
}
