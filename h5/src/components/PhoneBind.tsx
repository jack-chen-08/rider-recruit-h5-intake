import { useState } from 'react'
import { K, lsSet } from '../lib/storage'
import { tokenize } from '../lib/api'
import { looksLikePhone, maskPhone } from '../lib/mask'

export interface PhoneBindProps {
  currentMask?: string | null
  onBound: (mask: string) => void
}

/**
 * 手机号绑定：明文只在这一刻存在于内存，提交后立刻换成 vault token + 掩码。
 * 页面任何位置都不回显明文。
 */
export default function PhoneBind({ currentMask, onBound }: PhoneBindProps) {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async () => {
    if (!looksLikePhone(value)) {
      setErr('请输入 11 位手机号（演示请用 13800008000）')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const res = await tokenize('phone', value.trim())
      lsSet(K.phoneToken, res.token)
      lsSet(K.phoneMask, res.masked)
      setValue('')
      onBound(res.masked)
    } catch {
      setErr('绑定失败，请检查网络后重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack" data-testid="phone-bind-block">
      {currentMask ? (
        <div className="kv">
          <span className="kv__k">已绑定手机号</span>
          <span className="kv__v" data-testid="phone-mask">
            {currentMask}
          </span>
        </div>
      ) : null}
      <div className="composer__row">
        <input
          className="input"
          inputMode="numeric"
          placeholder="输入手机号（仅存脱敏 token）"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          data-testid="phone-input"
          aria-label="手机号"
        />
        <button type="button" className="btn btn--sm" onClick={submit} disabled={busy} data-testid="phone-bind">
          {busy ? '提交中' : currentMask ? '更新' : '绑定'}
        </button>
      </div>
      {err ? (
        <span className="muted" style={{ color: '#b91c1c' }}>
          {err}
        </span>
      ) : null}
      {value && !looksLikePhone(value) ? (
        <span className="muted">将保存为 {value.length >= 7 ? maskPhone(value) : '***'} 形式</span>
      ) : null}
    </div>
  )
}
