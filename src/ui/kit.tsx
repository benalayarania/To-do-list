import { X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useStore, type Toast } from '../store/store'

interface ControlProps { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }
export function Field({ label, error, hint, wide, children }: { label: string; error?: string; hint?: string; wide?: boolean; children: (props: ControlProps) => ReactNode }) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className={`field${wide ? ' wide' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} className={error ? 'error' : 'hint'}>{note}</p>}
    </div>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  // Layout effect: the dialog closes before it leaves the page, so the browser gives focus back.
  useLayoutEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={dialog} className="modal" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <header><h2 id={id}>{title}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X aria-hidden /></button></header>
      {children}
    </dialog>
  )
}

export function Toasts() {
  const { toasts, dismiss } = useStore()
  return <div className="toasts" role="status" aria-live="polite">{toasts.map((t) => <ToastItem key={t.id} toast={t} onDone={() => dismiss(t.id)} />)}</div>
}
function ToastItem({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  const [held, setHeld] = useState(false)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    if (held) return
    const timer = setTimeout(() => done.current(), 6000)
    return () => clearTimeout(timer)
  }, [held])
  return (
    <div className="toast" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <span>{toast.text}</span>
      {toast.undo && <button type="button" onClick={() => { toast.undo!(); onDone() }}>Undo</button>}
      <button type="button" className="icon-btn" onClick={onDone} aria-label="Dismiss"><X aria-hidden /></button>
    </div>
  )
}

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T; onChange: (value: T) => void }) {
  return <div className="segmented" role="group" aria-label={label}>{options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}</div>
}

export const Empty = ({ title, text, children }: { title: string; text?: string; children?: ReactNode }) => (
  <div className="empty"><strong>{title}</strong>{text && <p>{text}</p>}{children && <div className="empty-actions">{children}</div>}</div>
)
