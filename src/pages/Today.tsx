import { addDays, dayProgress, isOverdue, longDate, shortDate, sortTasks, weekday } from '../domain/model'
import { exampleFolio } from '../domain/files'
import { useStore } from '../store/store'
import { Empty } from '../ui/kit'
import { QuickAdd, TaskRow } from '../ui/tasks'

export function Today() {
  const { folio, now, change } = useStore()
  const open = folio.tasks.filter((t) => t.status !== 'done')
  const overdue = sortTasks(open.filter((t) => isOverdue(t, now)), 'due')
  const todays = sortTasks(open.filter((t) => t.due === now), 'priority')
  const finished = folio.tasks.filter((t) => t.completedOn === now)
  const week = Array.from({ length: 7 }, (_, i) => addDays(now, i + 1))
  const { done, total, ratio } = dayProgress(folio.tasks, now)
  const hour = new Date().getHours()
  return (
    <>
      <header className="today-head">
        <div>
          <h1>{hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}</h1>
          <p>{longDate(now)}</p>
        </div>
        {total > 0 && (
          <div className="ring" role="img" aria-label={`${done} of ${total} tasks done today`}>
            <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" /><circle cx="32" cy="32" r="27" pathLength={100} strokeDasharray={`${ratio * 100} 100`} data-empty={done === 0 || undefined} /></svg>
            <p><strong>{done} of {total}</strong>done today</p>
          </div>
        )}
      </header>
      <QuickAdd defaults={{ due: now }} label="Add a task for today" />
      {!folio.tasks.length && (
        <Empty title="A clear page" text="Type your first task above. Everything stays in this browser.">
          <button type="button" className="btn" onClick={() => change(exampleFolio(now), 'Example tasks added.')}>Explore with example tasks</button>
        </Empty>
      )}
      {overdue.length > 0 && <section className="group"><h2>Overdue <span>{overdue.length}</span></h2><ul>{overdue.map((t) => <li key={t.id}><TaskRow task={t} /></li>)}</ul></section>}
      {folio.tasks.length > 0 && (
        <section className="group">
          <h2>Today <span>{todays.length}</span></h2>
          {todays.length ? <ul>{todays.map((t) => <li key={t.id}><TaskRow task={t} hideDue /></li>)}</ul> : <p className="quiet">{done ? 'Everything for today is done.' : 'Nothing is due today.'}</p>}
        </section>
      )}
      {folio.tasks.length > 0 && (
        <section className="group">
          <h2>Next seven days</h2>
          <ol className="week">
            {week.map((day) => {
              const tasks = sortTasks(open.filter((t) => t.due === day), 'priority')
              return (
                <li key={day}>
                  <h3>{weekday(day)} <span>{shortDate(day)}</span></h3>
                  {tasks.length ? <ul>{tasks.map((t) => <li key={t.id}><i className={`dot ${folio.lists.find((l) => l.id === t.list)?.color}`} />{t.title}</li>)}</ul> : <p>Free</p>}
                </li>
              )
            })}
          </ol>
        </section>
      )}
      {finished.length > 0 && <section className="group"><h2>Done today <span>{finished.length}</span></h2><ul>{finished.map((t) => <li key={t.id}><TaskRow task={t} hideDue /></li>)}</ul></section>}
    </>
  )
}
