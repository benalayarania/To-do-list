/** Everything that shows or edits a task. */

import { CalendarDays, CircleAlert, Flag, Pencil, Plus, Trash2 } from 'lucide-react'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { PRIORITIES, STATUSES, dueLabel, isOverdue, isValidDate, parseQuickAdd, parseTags, withStatus, type Draft, type Priority, type Task } from '../domain/model'
import { useForm } from '../lib/useForm'
import { newId, useStore } from '../store/store'
import { Field, Modal, Segmented } from './kit'

export function TaskMeta({ task, hideDue }: { task: Task; hideDue?: boolean }) {
  const { folio, now } = useStore()
  const list = folio.lists.find((l) => l.id === task.list)
  const late = isOverdue(task, now)
  return (
    <span className="meta">
      {task.due && !hideDue && <span className={late ? 'late' : undefined}>{late ? <CircleAlert aria-hidden /> : <CalendarDays aria-hidden />}{late && 'Overdue, '}{dueLabel(task.due, now)}</span>}
      {task.priority !== 'medium' && <span className={`prio ${task.priority}`}><Flag aria-hidden />{task.priority === 'high' ? 'High' : 'Low'}</span>}
      {list && <span><i className={`dot ${list.color}`} />{list.name}</span>}
      {task.tags.map((t) => <span key={t}>#{t}</span>)}
    </span>
  )
}

/** One line in a list: checkbox, title that opens the editor, details, actions. */
export function TaskRow({ task, handle, hideDue }: { task: Task; handle?: ReactNode; hideDue?: boolean }) {
  const { setStatus, removeTask } = useStore()
  const [editing, setEditing] = useState(false)
  const done = task.status === 'done'
  return (
    <div className="task" data-done={done || undefined}>
      {handle}
      <label className="check"><input type="checkbox" checked={done} onChange={() => setStatus(task, done ? 'todo' : 'done')} aria-label={`Done: ${task.title}`} /></label>
      <div className="task-body">
        <button type="button" className="task-title" onClick={() => setEditing(true)} aria-label={`Open ${task.title}`}>{task.title}</button>
        <TaskMeta task={task} hideDue={hideDue} />
      </div>
      <div className="task-actions">
        <button type="button" className="icon-btn" onClick={() => setEditing(true)} aria-label={`Edit ${task.title}`}><Pencil aria-hidden /></button>
        <button type="button" className="icon-btn" onClick={() => removeTask(task)} aria-label={`Delete ${task.title}`}><Trash2 aria-hidden /></button>
      </div>
      {editing && <TaskForm task={task} onClose={() => setEditing(false)} />}
    </div>
  )
}

export function makeTask(draft: Partial<Task>, now: string): Task {
  return { id: newId(), title: '', notes: '', status: 'todo', priority: 'medium', list: 'personal', tags: [], due: '', createdOn: now, completedOn: null, ...draft }
}

export function TaskForm({ task, defaults, onClose }: { task?: Task; defaults?: Partial<Task>; onClose: () => void }) {
  const { folio, now, saveTask, removeTask } = useStore()
  const start = task ?? makeTask(defaults ?? {}, now)
  const { values, set, bind, errors, formProps } = useForm({ ...start, tagText: start.tags.join(', ') }, (v) => ({
    ...(!v.title.trim() && { title: 'Give the task a title.' }),
    ...(v.due && !isValidDate(v.due) && { due: 'Choose a valid date.' }),
  }), ({ tagText, status, ...v }) => {
    saveTask(withStatus({ ...v, status: start.status, title: v.title.trim(), notes: v.notes.trim(), tags: parseTags(tagText) }, status, now), task ? 'Task updated.' : 'Task added.')
    onClose()
  })
  return (
    <Modal title={task ? 'Edit task' : 'New task'} onClose={onClose}>
      <form {...formProps} className="form">
        <Field label="Title" error={errors.title} wide>{(p) => <input {...p} {...bind('title')} maxLength={200} autoComplete="off" autoFocus />}</Field>
        <Field label="Due date (optional)" error={errors.due}>{(p) => <input {...p} {...bind('due')} type="date" />}</Field>
        <Field label="List">{(p) => <select {...p} {...bind('list')}>{folio.lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>}</Field>
        <div className="field"><span className="label">Priority</span><Segmented<Priority> label="Priority" options={PRIORITIES} value={values.priority} onChange={(priority) => set({ priority })} /></div>
        <Field label="Status">{(p) => <select {...p} {...bind('status')}>{STATUSES.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select>}</Field>
        <Field label="Tags (optional)" hint="Separate them with commas or spaces." wide>{(p) => <input {...p} {...bind('tagText')} maxLength={160} autoComplete="off" />}</Field>
        <Field label="Notes (optional)" wide>{(p) => <textarea {...p} {...bind('notes')} rows={4} maxLength={2000} />}</Field>
        <div className="form-actions">
          {task && <button type="button" className="btn danger-text start" onClick={() => { removeTask(task); onClose() }}>Delete</button>}
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary">{task ? 'Save' : 'Add task'}</button>
        </div>
      </form>
    </Modal>
  )
}

/** One line to add a task, with a preview of what was understood. */
export function QuickAdd({ defaults, label = 'Add a task' }: { defaults?: Partial<Draft>; label?: string }) {
  const { folio, now, saveTask } = useStore()
  const [text, setText] = useState('')
  const [error, setError] = useState(false)
  const id = useId()
  const draft = parseQuickAdd(text, folio.lists, now, defaults)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!draft.title) return setError(true)
    saveTask(makeTask(draft, now), 'Task added.')
    setText('')
  }
  return (
    <form className="quick" onSubmit={submit} noValidate>
      <label htmlFor={id} className="sr-only">{label}</label>
      <div className="quick-row">
        <input id={id} value={text} onChange={(e) => { setText(e.target.value); setError(false) }} placeholder={label} maxLength={240} autoComplete="off" aria-invalid={error || undefined} aria-describedby={`${id}-help`} />
        <button type="submit" className="btn primary" aria-label="Add"><Plus aria-hidden /><span>Add</span></button>
      </div>
      <div id={`${id}-help`} className="quick-help">
        {error ? <p className="error">Type what needs doing first.</p>
          : draft.title && text.trim() ? <TaskMeta task={makeTask(draft, now)} />
          : <p>Try: Read chapter 3 <b>tomorrow !high #exam @study</b></p>}
      </div>
    </form>
  )
}
