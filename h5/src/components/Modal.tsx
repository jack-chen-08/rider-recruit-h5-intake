import type { ReactNode } from 'react'

export interface ModalProps {
  open: boolean
  title: string
  children?: ReactNode
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onCancel: () => void
  testId?: string
}

export default function Modal({
  open,
  title,
  children,
  confirmText = '确认',
  cancelText = '取消',
  onConfirm,
  onCancel,
  testId,
}: ModalProps) {
  if (!open) return null
  return (
    <div className="modal-mask" role="dialog" aria-modal="true" data-testid={testId}>
      <div className="modal">
        <h2 className="h2">{title}</h2>
        {children}
        <div className="row" style={{ gap: '0.5rem' }}>
          <button type="button" className="btn btn--quiet" onClick={onCancel} data-testid="modal-cancel">
            {cancelText}
          </button>
          <button type="button" className="btn btn--danger" onClick={onConfirm} data-testid="modal-confirm">
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
