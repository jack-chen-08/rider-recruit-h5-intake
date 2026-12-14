export interface ProgressBarProps {
  done: number
  total: number
}

export default function ProgressBar({ done, total }: ProgressBarProps) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return (
    <div data-testid="progress">
      <div className="progress__head">
        <span>信息收集进度</span>
        <span className="progress__num" data-testid="progress-text">
          {done}/{total}
        </span>
      </div>
      <div
        className="progress__track"
        role="progressbar"
        aria-valuenow={done}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label="信息收集进度"
      >
        <div className="progress__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
