import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { addMonths, isOverdue, longDate, monthGrid, monthName, sortTasks, weekday, type Task } from '../domain/model'
import { useStore } from '../store/store'
import { QuickAdd, TaskRow } from '../ui/tasks'

export function Calendar() {
  const { folio, now } = useStore()
  const [month, setMonth] = useState(now.slice(0, 7))
  const [selected, setSelected] = useState(now)
  const days = monthGrid(month)
  const byDay = new Map<string, Task[]>()
  for (const t of sortTasks(folio.tasks, 'priority')) if (t.due) byDay.set(t.due, [...(byDay.get(t.due) ?? []), t])
  const chosen = byDay.get(selected) ?? []
  const go = (by: number) => {
    const next = addMonths(month, by)
    setMonth(next)
    setSelected(next === now.slice(0, 7) ? now : `${next}-01`)
  }
  const color = (t: Task) => folio.lists.find((l) => l.id === t.list)?.color
  return (
    <>
      <div className="page-head">
        <h1 aria-live="polite">{monthName(month)}</h1>
        <div className="month-nav">
          <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Previous month"><ChevronLeft aria-hidden /></button>
          <button type="button" className="btn small" onClick={() => { setMonth(now.slice(0, 7)); setSelected(now) }}>Today</button>
          <button type="button" className="icon-btn" onClick={() => go(1)} aria-label="Next month"><ChevronRight aria-hidden /></button>
        </div>
      </div>
      <div className="calendar">
        <div className="cal-week" aria-hidden="true">{days.slice(0, 7).map((d) => <span key={d}>{weekday(d)}</span>)}</div>
        <div className="cal-grid">
          {days.map((day) => {
            const tasks = byDay.get(day) ?? []
            const open = tasks.filter((t) => t.status !== 'done').length
            return (
              <button
                key={day} type="button" className="cal-day" onClick={() => { setSelected(day); if (day.slice(0, 7) !== month) setMonth(day.slice(0, 7)) }}
                data-outside={day.slice(0, 7) !== month || undefined} data-today={day === now || undefined} aria-pressed={day === selected}
                aria-label={`${longDate(day)}, ${open ? `${open} open ${open === 1 ? 'task' : 'tasks'}` : 'no open tasks'}`}
              >
                <span className="num">{Number(day.slice(8))}</span>
                {tasks.slice(0, 3).map((t) => <span key={t.id} className="cal-task" data-done={t.status === 'done' || undefined} data-late={isOverdue(t, now) || undefined}><i className={`dot ${color(t)}`} /><span>{t.title}</span></span>)}
                {tasks.length > 3 && <span className="cal-more">{tasks.length - 3} more</span>}
              </button>
            )
          })}
        </div>
      </div>
      <section className="group">
        <h2>{longDate(selected)}</h2>
        <QuickAdd key={selected} defaults={{ due: selected }} label="Add a task for this day" />
        {chosen.length ? <ul>{chosen.map((t) => <li key={t.id}><TaskRow task={t} hideDue /></li>)}</ul> : <p className="quiet">Nothing is due on this day.</p>}
      </section>
    </>
  )
}
