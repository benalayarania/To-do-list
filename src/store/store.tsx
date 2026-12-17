import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { KEY, loadFolio, saveFolio } from '../domain/files'
import { today, withStatus, type Folio, type Status, type Task } from '../domain/model'

export interface Toast { id: number; text: string; undo?: () => void }
type Theme = 'light' | 'dark'

interface Store {
  folio: Folio
  /** Today's date. Moves on at midnight even if the page stays open. */
  now: string
  /** Replaces the data. With a message, the change can be undone. */
  change: (next: Folio, message?: string) => void
  setStatus: (task: Task, status: Status) => void
  saveTask: (task: Task, message: string) => void
  removeTask: (task: Task) => void
  notify: (text: string) => void
  toasts: Toast[]
  dismiss: (id: number) => void
  theme: Theme
  toggleTheme: () => void
}

const Context = createContext<Store | null>(null)
export function useStore(): Store {
  const store = useContext(Context)
  if (!store) throw new Error('useStore must be used inside StoreProvider')
  return store
}
export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}_${Math.random().toString(36).slice(2)}`

const THEME_KEY = 'taskfolio_theme'
function firstTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* storage blocked */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [folio, setFolio] = useState(loadFolio)
  const [now, setNow] = useState(today)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [theme, setTheme] = useState(firstTheme)
  const nextId = useRef(0)
  const warned = useRef(false)

  const push = useCallback((text: string, undo?: () => void) => {
    const id = ++nextId.current
    setToasts((all) => [...all.slice(-2), { id, text, undo }])
  }, [])

  useEffect(() => {
    if (saveFolio(folio) || warned.current) return
    warned.current = true
    push('This browser refused to save. Export a backup before closing the page.')
  }, [folio, push])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) setFolio(loadFolio()) }
    const onWake = () => setNow(today())
    const timer = setInterval(onWake, 60_000)
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onWake)
    return () => {
      clearInterval(timer)
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onWake)
    }
  }, [])

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])

  const store = useMemo<Store>(() => {
    const change = (next: Folio, message?: string) => {
      setFolio(next)
      if (message) push(message, () => setFolio(folio))
    }
    const replace = (task: Task) => ({ ...folio, tasks: folio.tasks.map((t) => (t.id === task.id ? task : t)) })
    return {
      folio, now, change, toasts, theme, notify: push,
      setStatus: (task, status) => change(replace(withStatus(task, status, now)), status === 'done' ? `“${task.title}” done.` : undefined),
      saveTask: (task, message) => change(folio.tasks.some((t) => t.id === task.id) ? replace(task) : { ...folio, tasks: [...folio.tasks, task] }, message),
      removeTask: (task) => change({ ...folio, tasks: folio.tasks.filter((t) => t.id !== task.id) }, `“${task.title}” deleted.`),
      dismiss: (id) => setToasts((all) => all.filter((t) => t.id !== id)),
      toggleTheme: () => {
        const next = theme === 'dark' ? 'light' : 'dark'
        setTheme(next)
        try { localStorage.setItem(THEME_KEY, next) } catch { /* storage blocked */ }
      },
    }
  }, [folio, now, toasts, theme, push])

  return <Context.Provider value={store}>{children}</Context.Provider>
}
