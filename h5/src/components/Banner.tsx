export interface BannerProps {
  tone?: 'info' | 'warn' | 'ok'
  children: React.ReactNode
  testId?: string
}

export default function Banner({ tone = 'info', children, testId }: BannerProps) {
  const cls =
    tone === 'warn' ? 'notice' : tone === 'ok' ? 'notice notice--ok' : 'notice notice--info'
  return (
    <div className={cls} data-testid={testId} role="status">
      {children}
    </div>
  )
}
