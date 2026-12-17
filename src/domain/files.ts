/** Storage, backup and example data. Anything read is checked entry by entry. */

import { COLORS, DEFAULT_LISTS, FALLBACK_LIST, addDays, emptyFolio, isValidDate, parseTags, today, type Color, type Folio, type List, type Priority, type Status, type Task } from './model'

export const KEY = 'taskfolio_data_v3'
export const OLD_KEY = 'taskfolio_tasks_v2'

type Raw = Record<string, unknown>
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const rows = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : [])
const date = (v: unknown) => (isValidDate(text(v, 10)) ? text(v, 10) : '')

/** Returns null when the data is not a folio at all. Also accepts the plain task array of version 2. */
export function parseFolio(raw: unknown): Folio | null {
  const data: Raw | null = Array.isArray(raw) ? { tasks: raw } : raw && typeof raw === 'object' ? (raw as Raw) : null
  if (!data || !Array.isArray(data.tasks)) return null
  const lists: List[] = []
  for (const l of Array.isArray(data.lists) ? rows(data.lists) : DEFAULT_LISTS) {
    const id = text(l.id, 60), name = text(l.name, 24)
    if (id && name && !lists.some((x) => x.id === id)) lists.push({ id, name, color: COLORS.includes(l.color as Color) ? (l.color as Color) : 'green' })
  }
  if (!lists.some((l) => l.id === FALLBACK_LIST)) lists.push(DEFAULT_LISTS.find((l) => l.id === FALLBACK_LIST)!)

  const now = today()
  const tasks = new Map<string, Task>()
  for (const t of rows(data.tasks)) {
    const id = text(t.id, 80), title = text(t.title ?? t.text, 200)
    if (!id || !title || tasks.has(id)) continue
    const status: Status = t.done === true ? 'done' : ['todo', 'doing', 'done'].includes(t.status as string) ? (t.status as Status) : 'todo'
    const list = text(t.list ?? t.category, 60)
    tasks.set(id, {
      id, title, status, notes: text(t.notes, 2000), due: date(t.due), createdOn: date(t.createdOn) || now,
      priority: ['high', 'medium', 'low'].includes(t.priority as string) ? (t.priority as Priority) : 'medium',
      list: lists.some((l) => l.id === list) ? list : FALLBACK_LIST,
      tags: Array.isArray(t.tags) ? parseTags(t.tags.filter((x) => typeof x === 'string').join(' ')) : [],
      // Version 2 did not record when a task was finished, so the day stays unknown.
      completedOn: status === 'done' ? date(t.completedOn) || null : null,
    })
  }
  return { tasks: [...tasks.values()], lists }
}

export function loadFolio(): Folio {
  for (const key of [KEY, OLD_KEY]) {
    try {
      const folio = parseFolio(JSON.parse(localStorage.getItem(key) ?? 'null'))
      if (folio) return folio
    } catch { /* damaged or blocked: try the next one */ }
  }
  return emptyFolio()
}
/** False when the browser refuses, for example when storage is full. */
export function saveFolio(folio: Folio): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(folio))
    return true
  } catch {
    return false
  }
}
export const toBackup = (folio: Folio) => JSON.stringify({ app: 'taskfolio', version: 3, ...folio }, null, 2)

export function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Invented tasks placed around today. */
export function exampleFolio(now: string): Folio {
  const tasks: Task[] = []
  const add = (title: string, list: string, priority: Priority, due: number | null, status: Status = 'todo', tags = '', notes = '', finished = 0) =>
    tasks.push({ id: `example_${tasks.length}`, title, list, priority, status, notes, tags: parseTags(tags), due: due === null ? '' : addDays(now, due), createdOn: addDays(now, -16), completedOn: status === 'done' ? addDays(now, finished) : null })
  add('Revise chapters 4 to 6', 'study', 'high', 0, 'doing', 'exam statistics', 'Focus on confidence intervals and the solved exercises.')
  add('Send the project update to the team', 'work', 'high', 0, 'todo', 'report')
  add('Book a dentist appointment', 'personal', 'medium', 0, 'todo', 'health')
  add('Return the library books', 'personal', 'low', -2, 'todo', 'errands')
  add('Prepare the demo slides', 'work', 'high', 1, 'doing', 'presentation')
  add('Solve last year’s exam', 'study', 'high', 2, 'todo', 'exam')
  add('Buy groceries', 'personal', 'medium', 1, 'todo', 'errands')
  add('Review the pull request', 'work', 'medium', 3, 'todo', 'code')
  add('Group session at the library', 'study', 'medium', 4, 'todo', 'statistics')
  add('Statistics exam', 'study', 'high', 6, 'todo', 'exam')
  add('Plan the weekend trip', 'personal', 'low', 9, 'todo', 'travel')
  add('Write the retrospective notes', 'work', 'low', 12, 'todo', 'report')
  add('Learn about CSS container queries', 'study', 'low', null, 'todo', 'code')
  const finished: [string, string, number, number][] = [
    ['Outline the report', 'work', 0, 0], ['Water the plants', 'personal', 0, 0], ['Summarise chapter 3', 'study', -1, -1], ['Reply to the supplier', 'work', -1, -1],
    ['Fix the login bug', 'work', -2, -2], ['Flashcards, set 2', 'study', -2, -2], ['Call grandma', 'personal', -3, -3], ['Summarise chapter 2', 'study', -5, -4],
    ['Update the README', 'work', -4, -4], ['Clean the desk', 'personal', -6, -5], ['Flashcards, set 1', 'study', -7, -7], ['Weekly report', 'work', -8, -8], ['Summarise chapter 1', 'study', -9, -10], ['Pay the phone bill', 'personal', -10, -11],
  ]
  for (const [title, list, due, day] of finished) add(title, list, 'medium', due, 'done', '', '', day)
  return { tasks, lists: DEFAULT_LISTS }
}
