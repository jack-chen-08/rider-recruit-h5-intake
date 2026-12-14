import type { ReactNode } from 'react'

export interface SectionCardProps {
  title?: string
  extra?: ReactNode
  children: ReactNode
  testId?: string
}

export default function SectionCard({ title, extra, children, testId }: SectionCardProps) {
  return (
    <section className="card" data-testid={testId}>
      {title || extra ? (
        <div className="row row--between" style={{ marginBottom: '0.5rem' }}>
          {title ? <span className="h2" style={{ margin: 0 }}>{title}</span> : <span />}
          {extra}
        </div>
      ) : null}
      {children}
    </section>
  )
}
