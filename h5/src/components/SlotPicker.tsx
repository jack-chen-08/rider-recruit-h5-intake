export interface SlotPickerProps {
  slots: string[]
  value: string
  onChange: (slot: string) => void
}

export default function SlotPicker({ slots, value, onChange }: SlotPickerProps) {
  return (
    <div className="stack" data-testid="slot-picker">
      {slots.map((slot) => (
        <label key={slot} className={`slot ${value === slot ? 'slot--on' : ''}`} data-testid="slot-option">
          <input
            type="radio"
            name="slot"
            value={slot}
            checked={value === slot}
            onChange={() => onChange(slot)}
          />
          <span>{slot}</span>
        </label>
      ))}
    </div>
  )
}
