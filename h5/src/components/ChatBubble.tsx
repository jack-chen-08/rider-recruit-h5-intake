export interface ChatBubbleProps {
  role: 'user' | 'assistant'
  text: string
  status?: 'pending' | 'sent' | 'error'
  testId?: string
}

export default function ChatBubble({ role, text, status, testId }: ChatBubbleProps) {
  const offlineHint =
    status === 'pending' ? '待发送（网络恢复后自动重发）' : status === 'error' ? '发送失败' : ''
  return (
    <div
      className={`bubble bubble--${role}`}
      data-testid={testId}
      data-role={role}
      data-status={status ?? 'sent'}
    >
      {text}
      {offlineHint ? <span className="bubble__meta">{offlineHint}</span> : null}
    </div>
  )
}
