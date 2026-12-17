import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Search } from 'lucide-react'
import { useId, useState } from 'react'
import { NO_FILTER, PRIORITIES, allTags, filterTasks, place, sortTasks, type Filter, type Priority, type Sort, type Task } from '../domain/model'
import { useStore } from '../store/store'
import { Empty, Segmented } from '../ui/kit'
import { QuickAdd, TaskRow } from '../ui/tasks'

/** Dragging by touch needs a short hold, so the page can still scroll. */
export const useDragSensors = () => useSensors(
  useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
  useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
)

function SortableRow({ task }: { task: Task }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: task.id })
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} data-dragging={isDragging || undefined}>
      <TaskRow task={task} handle={<button type="button" ref={setActivatorNodeRef} className="handle" {...attributes} {...listeners} aria-label={`Reorder ${task.title}`}><GripVertical aria-hidden /></button>} />
    </li>
  )
}

export function Tasks({ list = 'all' }: { list?: string }) {
  const { folio, now, change } = useStore()
  const [filter, setFilter] = useState<Filter>(NO_FILTER)
  const [sort, setSort] = useState<Sort>('manual')
  const sensors = useDragSensors()
  const searchId = useId()
  const active = { ...filter, list }
  const shown = sortTasks(filterTasks(folio, active), sort)
  const tags = allTags(folio.tasks)
  const current = folio.lists.find((l) => l.id === list)
  const filtered = filter.query !== '' || filter.priority !== 'all' || filter.tag !== ''

  const onDragEnd = ({ active: from, over }: DragEndEvent) => {
    if (!over || over.id === from.id) return
    const ids = shown.map((t) => t.id)
    const down = ids.indexOf(String(over.id)) > ids.indexOf(String(from.id))
    change({ ...folio, tasks: place(folio.tasks, String(from.id), down ? { after: String(over.id) } : { before: String(over.id) }, now) })
  }
  return (
    <>
      <h1>{list === 'all' ? 'All tasks' : current?.name ?? 'List not found'}</h1>
      {list !== 'all' && !current ? <Empty title="This list no longer exists."><a className="btn" href="#/tasks">See all tasks</a></Empty> : <>
        <QuickAdd key={list} defaults={current && { list: current.id }} />
        <div className="filters">
          <div className="search"><label htmlFor={searchId} className="sr-only">Search tasks</label><Search aria-hidden /><input id={searchId} type="search" placeholder="Search tasks" value={filter.query} onChange={(e) => setFilter({ ...filter, query: e.target.value })} /></div>
          <Segmented label="Show" options={[['open', 'Open'], ['done', 'Done'], ['all', 'All']]} value={filter.show} onChange={(show) => setFilter({ ...filter, show })} />
          <select aria-label="Priority" value={filter.priority} onChange={(e) => setFilter({ ...filter, priority: e.target.value as Priority | 'all' })}>
            <option value="all">Any priority</option>{PRIORITIES.map(([v, text]) => <option key={v} value={v}>{text} priority</option>)}
          </select>
          {tags.length > 0 && <select aria-label="Tag" value={filter.tag} onChange={(e) => setFilter({ ...filter, tag: e.target.value })}><option value="">Any tag</option>{tags.map((t) => <option key={t} value={t}>#{t}</option>)}</select>}
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="manual">My order</option><option value="due">By due date</option><option value="priority">By priority</option><option value="title">By title</option>
          </select>
        </div>
        <p className="quiet" aria-live="polite">{shown.length} {shown.length === 1 ? 'task' : 'tasks'}{filtered && <button type="button" className="link" onClick={() => setFilter({ ...NO_FILTER, show: filter.show })}>Clear filters</button>}</p>
        {!shown.length ? <Empty title={filtered ? 'Nothing matches these filters.' : filter.show === 'done' ? 'Nothing finished yet.' : 'Nothing left to do here.'} /> : sort === 'manual' ? (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={shown.map((t) => t.id)} strategy={verticalListSortingStrategy}><ul className="task-list">{shown.map((t) => <SortableRow key={t.id} task={t} />)}</ul></SortableContext>
          </DndContext>
        ) : <ul className="task-list">{shown.map((t) => <li key={t.id}><TaskRow task={t} /></li>)}</ul>}
      </>}
    </>
  )
}
