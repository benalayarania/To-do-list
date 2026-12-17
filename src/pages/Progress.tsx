import { Download, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { download, parseFolio, toBackup } from '../domain/files'
import { completedPerDay, longDate, onTimeRate, streak, weekday, type Folio } from '../domain/model'
import { useStore } from '../store/store'
import { Empty, Modal } from '../ui/kit'

export function Progress() {
  const { folio, now } = useStore()
  const days = completedPerDay(folio.tasks, now, 14)
  const thisWeek = days.slice(7).reduce((s, d) => s + d.count, 0)
  const lastWeek = days.slice(0, 7).reduce((s, d) => s + d.count, 0)
  const top = Math.max(4, ...days.map((d) => d.count))
  const run = streak(folio.tasks, now)
  const rate = onTimeRate(folio.tasks)
  const [active, setActive] = useState<number | null>(null)
  return (
    <>
      <h1>Progress</h1>
      <dl className="stats">
        <div><dt>Finished in seven days</dt><dd>{thisWeek}</dd><dd className="note">{lastWeek} in the seven days before</dd></div>
        <div><dt>Days in a row</dt><dd>{run}</dd><dd className="note">{run ? 'with something finished' : 'Finish a task to start'}</dd></div>
        <div><dt>Done on time</dt><dd>{rate === null ? '–' : `${Math.round(rate * 100)}%`}</dd><dd className="note">of finished tasks with a date</dd></div>
      </dl>
      <section className="panel">
        <h2>Tasks finished per day</h2>
        {days.some((d) => d.count) ? (
          <figure className="chart">
            <ul onMouseLeave={() => setActive(null)}>
              {days.map((d, i) => (
                <li key={d.day} tabIndex={0} aria-label={`${longDate(d.day)}: ${d.count}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
                  <span className="bar" style={{ height: `${(d.count / top) * 100}%` }}>{d.count > 0 && <b>{d.count}</b>}</span>
                  <small>{weekday(d.day)}</small>
                  {active === i && <span className="tip" data-side={i < 3 ? 'start' : i > 10 ? 'end' : undefined}>{longDate(d.day)}: {d.count}</span>}
                </li>
              ))}
            </ul>
          </figure>
        ) : <Empty title="Nothing finished in the last 14 days." text="Tick off a task and it appears here." />}
      </section>
      <section className="panel">
        <h2>By list</h2>
        <ul className="list-bars">
          {folio.lists.map((l) => {
            const all = folio.tasks.filter((t) => t.list === l.id)
            const done = all.filter((t) => t.status === 'done').length
            return <li key={l.id}><span><i className={`dot ${l.color}`} />{l.name}</span><span>{all.length ? `${done} of ${all.length} done` : 'No tasks'}</span><span className="track"><span style={{ width: all.length ? `${(done / all.length) * 100}%` : 0 }} /></span></li>
          })}
        </ul>
      </section>
      <Backup />
    </>
  )
}

function Backup() {
  const { folio, change, notify } = useStore()
  const [error, setError] = useState('')
  const [incoming, setIncoming] = useState<Folio | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const read = async (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0]
    e.target.value = '' // so the same file can be chosen again
    setError('')
    if (!chosen) return
    let parsed: Folio | null = null
    try { parsed = parseFolio(JSON.parse(await chosen.text())) } catch { /* not JSON */ }
    if (parsed) setIncoming(parsed)
    else setError('This file is not a Taskfolio backup. Choose a .json file exported from this page.')
  }
  return (
    <section className="panel">
      <h2>Your data</h2>
      <p>Your tasks are stored in this browser only. Export a backup from time to time, or to move to another device.</p>
      <div className="data-actions">
        <button type="button" className="btn" onClick={() => { download(`taskfolio-${new Date().toISOString().slice(0, 10)}.json`, toBackup(folio)); notify('Backup exported.') }}><Download aria-hidden />Export backup</button>
        <button type="button" className="btn" onClick={() => file.current!.click()}><Upload aria-hidden />Import backup</button>
        <input ref={file} type="file" accept=".json,application/json" onChange={read} hidden aria-label="Backup file" />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {incoming && (
        <Modal title="Import backup" onClose={() => setIncoming(null)}>
          <p>This replaces your {folio.tasks.length} tasks with the {incoming.tasks.length} in the file. You can undo it for a few seconds.</p>
          <div className="form-actions"><button type="button" className="btn" onClick={() => setIncoming(null)}>Cancel</button><button type="button" className="btn primary" onClick={() => { change(incoming, 'Backup restored.'); setIncoming(null) }}>Replace my tasks</button></div>
        </Modal>
      )}
    </section>
  )
}
