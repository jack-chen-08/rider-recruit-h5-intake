/** 手机号脱敏：13800008000 -> 138****8000 */
export function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, '')
  if (digits.length < 7) return '***'
  return `${digits.slice(0, 3)}****${digits.slice(-4)}`
}

export function looksLikePhone(value: string): boolean {
  return /^1[3-9]\d{9}$/.test(value.trim())
}

/** 任意文本里出现手机号时的兜底打码（防止明文进气泡/日志） */
export function scrubPhones(text: string): string {
  return text.replace(/(?<!\d)(1[3-9]\d{9})(?!\d)/g, (m) => maskPhone(m))
}
