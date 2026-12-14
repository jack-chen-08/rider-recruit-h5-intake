import { useState } from 'react'

export interface TopBarProps {
  /** 右侧附加动作按钮文案，默认「转人工」 */
  actionLabel?: string
  onAction?: () => void
}

/**
 * 全站固定顶部条：AI 生成内容标识 + 随时转人工入口。
 * sticky 定位，滚动时始终可见（硬性验收点）。
 */
export default function TopBar({ actionLabel = '转人工', onAction }: TopBarProps) {
  const [handoff, setHandoff] = useState(false)
  return (
    <header className="topbar" data-testid="ai-bar" role="banner">
      <span className="topbar__dot" aria-hidden="true" />
      <span className="topbar__text" data-testid="ai-bar-text">
        本服务由 AI 提供 · 可随时转人工
      </span>
      <button
        type="button"
        className="topbar__action"
        data-testid="handoff-btn"
        onClick={() => {
          setHandoff(true)
          onAction?.()
        }}
        aria-label={actionLabel}
      >
        {actionLabel}
      </button>
      {handoff ? (
        <div className="modal-mask" role="dialog" aria-modal="true" data-testid="handoff-modal">
          <div className="modal">
            <h2 className="h2">已发起转人工</h2>
            <p className="p">
              演示环境：真实产品中此操作会把会话与已收集信息推给人工客服，AI 内容不再生成。当前仅记录行为，不做外呼。
            </p>
            <button type="button" className="btn" onClick={() => setHandoff(false)}>
              知道了
            </button>
          </div>
        </div>
      ) : null}
    </header>
  )
}
