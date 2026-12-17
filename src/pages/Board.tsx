import { DndContext, DragOverlay, closestCorners, useDroppable, type DragEndEvent, type DragOverEvent } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Plus } from 'lucide-react'
import { useState } from 'react'
import { STATUSES, place, type Status, type Task } from '../domain/model'
import { useStore } from '../store/store'
import { TaskForm, TaskMeta } from '../ui/tasks'
import { useDragSensors } from './Tasks'

const DONE_SHOWN = 12

export function Board() {
  const { folio, now, change } = useStore()
  const sensors = useDragSensors()
  const [dragged, setDragged] = useState<string | null>(null)
  /** Order while dragging; saved when the card is dropped. */
  const [draft, setDraft] = useState<Task[] | null>(null)
  const [adding, setAdding] = useState<Status | null>(null)
  const tasks = draft ?? folio.tasks
  const column = (status: Status) => {
    const all = tasks.filter((t) => t.status === status)
    // Finished tasks pile up, so only the latest are shown.
    return status === 'done' ? all.sort((a, b) => (b.completedOn ?? '').localeCompare(a.completedOn ?? '')) : all
  }

  const move = (active: string, over: string): Task[] => {
    const task = tasks.find((t) => t.id === active)!
    if (STATUSES.some(([s]) => s === over)) return task.status === over ? tasks : place(tasks, active, { status: over as Status }, now)
    const target = tasks.find((t) => t.id === over)
    if (!target || active === over) return tasks
    const down = task.status === target.status && tasks.indexOf(target) > tasks.indexOf(task)
    return place(tasks, active, { [down ? 'after' : 'before']: over, status: target.status }, now)
  }
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    const status = STATUSES.find(([s]) => s === over.id)?.[0] ?? tasks.find((t) => t.id === over.id)?.status
    if (status && status !== tasks.find((t) => t.id === active.id)?.status) setDraft(move(String(active.id), String(over.id)))
  }
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const before = folio.tasks.find((t) => t.id === active.id)!
    const next = over ? move(String(active.id), String(over.id)) : folio.tasks
    const after = next.find((t) => t.id === active.id)!
    if (next !== folio.tasks) change({ ...folio, tasks: next }, after.status !== before.status ? `Moved to ${STATUSES.find(([s]) => s === after.status)![1]}.` : undefined)
    setDraft(null)
    setDragged(null)
  }
  const overlay = tasks.find((t) => t.id === dragged)
  return (
    <>
      <h1>Board</h1>
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={({ active }) => setDragged(String(active.id))} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => { setDraft(null); setDragged(null) }}>
        <div className="board">
          {STATUSES.map(([status, label]) => <Column key={status} status={status} label={label} tasks={column(status)} onAdd={() => setAdding(status)} />)}
        </div>
        <DragOverlay>{overlay && <div className="card lifted"><span className="handle"><GripVertical aria-hidden /></span><div className="task-body"><span className="task-title">{overlay.title}</span><TaskMeta task={overlay} /></div></div>}</DragOverlay>
      </DndContext>
      {adding && <TaskForm defaults={{ status: adding, completedOn: adding === 'done' ? now : null }} onClose={() => setAdding(null)} />}
    </>
  )
}

function Column({ status, label, tasks, onAdd }: { status: Status; label: string; tasks: Task[]; onAdd: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  const shown = status === 'done' ? tasks.slice(0, DONE_SHOWN) : tasks
  return (
    <section ref={setNodeRef} className="column" data-over={isOver || undefined} aria-label={label}>
      <header><h2>{label} <span>{tasks.length}</span></h2><button type="button" className="icon-btn" onClick={onAdd} aria-label={`Add to ${label}`}><Plus aria-hidden /></button></header>
      <SortableContext items={shown.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <ul>{shown.map((t) => <Card key={t.id} task={t} />)}</ul>
      </SortableContext>
      {!tasks.length && <p className="quiet">Drop a task here.</p>}
      {tasks.length > shown.length && <p className="quiet">{tasks.length - shown.length} older tasks are in All tasks.</p>}
    </section>
  )
}

function Card({ task }: { task: Task }) {
  const [editing, setEditing] = useState(false)
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: task.id })
  return (
    <li ref={setNodeRef} className="card" style={{ transform: CSS.Translate.toString(transform), transition }} data-dragging={isDragging || undefined} data-done={task.status === 'done' || undefined}>
      <button type="button" ref={setActivatorNodeRef} className="handle" {...attributes} {...listeners} aria-label={`Move ${task.title}`}><GripVertical aria-hidden /></button>
      <div className="task-body">
        <button type="button" className="task-title" onClick={() => setEditing(true)} aria-label={`Open ${task.title}`}>{task.title}</button>
        <TaskMeta task={task} hideDue={task.status === 'done'} />
      </div>
      {editing && <TaskForm task={task} onClose={() => setEditing(false)} />}
    </li>
  )
}
