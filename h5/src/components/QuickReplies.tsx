export interface QuickRepliesProps {
  options: string[]
  onPick: (value: string) => void
}

export default function QuickReplies({ options, onPick }: QuickRepliesProps) {
  if (options.length === 0) return null
  return (
    <div className="quick" data-testid="quick-replies">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          className="btn btn--quiet btn--sm"
          data-testid="quick-reply"
          onClick={() => onPick(opt)}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}
