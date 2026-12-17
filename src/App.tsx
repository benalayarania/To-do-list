import { CalendarDays, ChartNoAxesColumn, Columns3, ListTodo, Moon, Pencil, Plus, Sun, Sunrise } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { COLORS, FALLBACK_LIST, isOverdue, withoutList, type List } from './domain/model'
import { navigate, usePath } from './lib/router'
import { useForm } from './lib/useForm'
import { Board } from './pages/Board'
import { Calendar } from './pages/Calendar'
import { Progress } from './pages/Progress'
import { Tasks } from './pages/Tasks'
import { Today } from './pages/Today'
import { StoreProvider, newId, useStore } from './store/store'
import { Empty, Field, Modal, Toasts } from './ui/kit'

const VIEWS = [
  { path: '/', label: 'Today', short: 'Today', icon: Sunrise, View: Today },
  { path: '/tasks', label: 'All tasks', short: 'Tasks', icon: ListTodo, View: Tasks },
  { path: '/board', label: 'Board', short: 'Board', icon: Columns3, View: Board },
  { path: '/calendar', label: 'Calendar', short: 'Calendar', icon: CalendarDays, View: Calendar },
  { path: '/progress', label: 'Progress', short: 'Progress', icon: ChartNoAxesColumn, View: Progress },
]

function Shell() {
  const path = usePath()
  const { folio, now, theme, toggleTheme } = useStore()
  const [editing, setEditing] = useState<List | null>(null)
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)
  const view = VIEWS.find((v) => v.path === path)
  const listId = path.startsWith('/lists/') ? decodeURIComponent(path.slice(7)) : null
  const title = view?.label ?? folio.lists.find((l) => l.id === listId)?.name ?? 'Not found'
  const due = folio.tasks.filter((t) => t.status !== 'done' && (t.due === now || isOverdue(t, now))).length

  useEffect(() => { document.title = `${title} | Taskfolio` }, [title])
  useEffect(() => {
    if (first.current) { first.current = false; return }
    main.current?.focus()
    window.scrollTo(0, 0)
  }, [path])

  return (
    <div className="app">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus() }}>Skip to content</a>
      <aside className="side">
        <a className="logo" href="#/">Taskfolio</a>
        <nav className="views" aria-label="Views">
          {VIEWS.map(({ path: to, label, short, icon: Icon }) => (
            <a key={to} href={`#${to}`} aria-current={to === path ? 'page' : undefined}><Icon aria-hidden /><span className="long">{label}</span><span className="short">{short}</span>{to === '/' && due > 0 && <span className="count" aria-label={`${due} due`}>{due}</span>}</a>
          ))}
        </nav>
        <nav className="lists" aria-label="Lists">
          <header><h2>Lists</h2><button type="button" className="icon-btn" onClick={() => setEditing({ id: '', name: '', color: 'teal' })} aria-label="New list"><Plus aria-hidden /></button></header>
          {folio.lists.map((l) => (
            <div key={l.id}>
              <a href={`#/lists/${encodeURIComponent(l.id)}`} aria-current={l.id === listId ? 'page' : undefined}><i className={`dot ${l.color}`} /><span>{l.name}</span><span className="open">{folio.tasks.filter((t) => t.list === l.id && t.status !== 'done').length}</span></a>
              <button type="button" className="icon-btn" onClick={() => setEditing(l)} aria-label={`Edit list ${l.name}`}><Pencil aria-hidden /></button>
            </div>
          ))}
        </nav>
        <button type="button" className="theme" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>{theme === 'dark' ? <Sun aria-hidden /> : <Moon aria-hidden />}<span aria-hidden="true">{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span></button>
      </aside>
      <main ref={main} id="main" tabIndex={-1}>
        {view ? <view.View /> : listId !== null ? <Tasks key={listId} list={listId} /> : <><h1>Page not found</h1><Empty title="This address does not exist."><a className="btn" href="#/">Go to Today</a></Empty></>}
      </main>
      <Toasts />
      {editing && <ListForm list={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function ListForm({ list, onClose }: { list: List; onClose: () => void }) {
  const { folio, change } = useStore()
  const isNew = !list.id
  const { values, set, bind, errors, formProps } = useForm(list, (l) => {
    const name = l.name.trim().toLowerCase()
    if (!name) return { name: 'Give the list a name.' }
    return folio.lists.some((x) => x.id !== l.id && x.name.toLowerCase() === name) ? { name: 'You already have a list with this name.' } : {}
  }, (l) => {
    const saved = { ...l, id: l.id || newId(), name: l.name.trim() }
    change({ ...folio, lists: isNew ? [...folio.lists, saved] : folio.lists.map((x) => (x.id === saved.id ? saved : x)) }, `List ${saved.name} ${isNew ? 'added' : 'updated'}.`)
    onClose()
  })
  const remove = () => {
    change(withoutList(folio, list.id), `List ${list.name} deleted. Its tasks are now in Personal.`)
    onClose()
    navigate('/tasks')
  }
  return (
    <Modal title={isNew ? 'New list' : 'Edit list'} onClose={onClose}>
      <form {...formProps} className="form">
        <Field label="Name" error={errors.name} wide>{(p) => <input {...p} {...bind('name')} maxLength={24} autoComplete="off" autoFocus />}</Field>
        <fieldset className="wide"><legend>Color</legend><div className="colors">{COLORS.map((c) => <label key={c}><input type="radio" name="color" checked={values.color === c} onChange={() => set({ color: c })} aria-label={c} /><i className={`dot ${c}`} /></label>)}</div></fieldset>
        <div className="form-actions">
          {!isNew && list.id !== FALLBACK_LIST && <button type="button" className="btn danger-text start" onClick={remove}>Delete list</button>}
          <button type="button" className="btn" onClick={onClose}>Cancel</button><button type="submit" className="btn primary">{isNew ? 'Add list' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  )
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>
}
