import { FIELD_LABELS, FIELD_ORDER } from '../lib/types'

export interface FieldChipsProps {
  collected: string[]
}

/** 已收集字段名 chip：未收集灰、已收集绿 */
export default function FieldChips({ collected }: FieldChipsProps) {
  return (
    <div className="chips" data-testid="field-chips">
      {FIELD_ORDER.map((key) => {
        const on = collected.includes(key)
        return (
          <span
            key={key}
            className={on ? 'chip chip--on' : 'chip'}
            data-testid={`chip-${key}`}
            data-collected={on ? '1' : '0'}
          >
            {FIELD_LABELS[key]}
          </span>
        )
      })}
    </div>
  )
}
