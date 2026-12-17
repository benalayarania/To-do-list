/** Data types and rules. Pure functions, no interface code. */

export type Status = 'todo' | 'doing' | 'done'
export type Priority = 'high' | 'medium' | 'low'

export interface Task {
  id: string
  title: string
  notes: string
  status: Status
  priority: Priority
  /** List id. */
  list: string
  tags: string[]
  /** YYYY-MM-DD, or empty. */
  due: string
  createdOn: string
  completedOn: string | null
}
export interface List { id: string; name: string; color: Color }
export interface Folio {
  /** The array order is the manual order. */
  tasks: Task[]
  lists: List[]
}

export const STATUSES: [Status, string][] = [['todo', 'To do'], ['doing', 'In progress'], ['done', 'Done']]
export const PRIORITIES: [Priority, string][] = [['high', 'High'], ['medium', 'Medium'], ['low', 'Low']]
export const COLORS = ['green', 'blue', 'plum', 'amber', 'teal', 'rose'] as const
export type Color = (typeof COLORS)[number]
/** Ids match version 2, so older tasks keep their list. "personal" cannot be deleted. */
export const DEFAULT_LISTS: List[] = [
  { id: 'study', name: 'Study', color: 'blue' },
  { id: 'work', name: 'Work', color: 'plum' },
  { id: 'personal', name: 'Personal', color: 'green' },
]
export const FALLBACK_LIST = 'personal'
export const emptyFolio = (): Folio => ({ tasks: [], lists: DEFAULT_LISTS })

/* ----------------------------------------------------------------- dates */
const pad = (n: number) => String(n).padStart(2, '0')
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => toISO(new Date())
/** Noon avoids surprises on the days when clocks change. */
export const toDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}
export const isValidDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && toISO(toDate(v)) === v
export function addDays(iso: string, days: number): string {
  const d = toDate(iso)
  d.setDate(d.getDate() + days)
  return toISO(d)
}
export const daysBetween = (from: string, to: string) => Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000)
export function addMonths(month: string, by: number): string {
  const d = toDate(`${month}-01`)
  return toISO(new Date(d.getFullYear(), d.getMonth() + by, 1)).slice(0, 7)
}
/** Whole weeks, Monday first, that cover the month. */
export function monthGrid(month: string): string[] {
  const first = `${month}-01`
  const start = addDays(first, -((toDate(first).getDay() + 6) % 7))
  const next = `${addMonths(month, 1)}-01`
  const days = daysBetween(start, next)
  return Array.from({ length: Math.ceil(days / 7) * 7 }, (_, i) => addDays(start, i))
}
const format = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('en', options)
  return (iso: string) => f.format(toDate(iso))
}
export const longDate = format({ weekday: 'long', day: 'numeric', month: 'long' })
export const shortDate = format({ day: 'numeric', month: 'short' })
export const weekday = format({ weekday: 'short' })
export const monthName = (month: string) => format({ month: 'long', year: 'numeric' })(`${month}-01`)
export function dueLabel(due: string, now: string): string {
  const days = daysBetween(now, due)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  if (days > 1 && days < 7) return format({ weekday: 'long' })(due)
  return due.slice(0, 4) === now.slice(0, 4) ? shortDate(due) : format({ day: 'numeric', month: 'short', year: 'numeric' })(due)
}

/* ----------------------------------------------------------------- tasks */
export const isOverdue = (t: Task, now: string) => t.status !== 'done' && t.due !== '' && t.due < now

export const withStatus = (t: Task, status: Status, now: string): Task =>
  t.status === status ? t : { ...t, status, completedOn: status === 'done' ? now : null }

/** Moves a task next to another one, and optionally to another status. Without a neighbour it goes last. */
export function place(tasks: Task[], id: string, target: { before?: string; after?: string; status?: Status }, now: string): Task[] {
  const moved = tasks.find((t) => t.id === id)
  if (!moved || target.before === id || target.after === id) return tasks
  const rest = tasks.filter((t) => t.id !== id)
  const task = target.status ? withStatus(moved, target.status, now) : moved
  const before = target.before ? rest.findIndex((t) => t.id === target.before) : -1
  const after = target.after ? rest.findIndex((t) => t.id === target.after) : -1
  const index = before >= 0 ? before : after >= 0 ? after + 1 : rest.length
  return [...rest.slice(0, index), task, ...rest.slice(index)]
}

export interface Filter { query: string; show: 'open' | 'done' | 'all'; list: string; priority: Priority | 'all'; tag: string }
export const NO_FILTER: Filter = { query: '', show: 'open', list: 'all', priority: 'all', tag: '' }
export type Sort = 'manual' | 'due' | 'priority' | 'title'

const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
export function filterTasks(folio: Folio, f: Filter): Task[] {
  const names = new Map(folio.lists.map((l) => [l.id, l.name]))
  const words = normalize(f.query).split(/\s+/).filter(Boolean)
  return folio.tasks.filter((t) => {
    if (f.show !== 'all' && (t.status === 'done') !== (f.show === 'done')) return false
    if (f.list !== 'all' && t.list !== f.list) return false
    if (f.priority !== 'all' && t.priority !== f.priority) return false
    if (f.tag && !t.tags.includes(f.tag)) return false
    const text = normalize(`${t.title} ${t.notes} ${names.get(t.list) ?? ''} ${t.tags.map((x) => `#${x}`).join(' ')}`)
    return words.every((w) => text.includes(w))
  })
}

const WEIGHT: Record<Priority, number> = { high: 0, medium: 1, low: 2 }
/** Ties keep the manual order. Tasks without a date come last. */
export function sortTasks(tasks: Task[], sort: Sort): Task[] {
  const by: Record<Sort, (a: Task, b: Task) => number> = {
    manual: () => 0,
    due: (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || WEIGHT[a.priority] - WEIGHT[b.priority],
    priority: (a, b) => WEIGHT[a.priority] - WEIGHT[b.priority] || (a.due || '9999').localeCompare(b.due || '9999'),
    title: (a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base', numeric: true }),
  }
  return [...tasks].sort(by[sort])
}

export const allTags = (tasks: Task[]) => [...new Set(tasks.flatMap((t) => t.tags))].sort()
/** "Exam, #Math  exam" becomes ["exam", "math"]. */
export const parseTags = (text: string) => [...new Set(text.split(/[\s,]+/).map(cleanTag).filter(Boolean))].slice(0, 8)
const cleanTag = (s: string) => s.replace(/^#+/, '').replace(/[^\p{L}\p{N}_-]/gu, '').toLowerCase().slice(0, 24)

/** Deleting a list moves its tasks to Personal. */
export function withoutList(folio: Folio, id: string): Folio {
  if (id === FALLBACK_LIST) return folio
  return { lists: folio.lists.filter((l) => l.id !== id), tasks: folio.tasks.map((t) => (t.list === id ? { ...t, list: FALLBACK_LIST } : t)) }
}

/* ------------------------------------------------------------- quick add */
export type Draft = Pick<Task, 'title' | 'due' | 'priority' | 'list' | 'tags'>
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const LEVELS: Record<string, Priority> = { high: 'high', '1': 'high', medium: 'medium', '2': 'medium', low: 'low', '3': 'low' }

/**
 * Reads "Read chapter 3 tomorrow !high #exam @study".
 * A day counts only as the last plain word, so "Plan Monday meeting" keeps its title.
 */
export function parseQuickAdd(text: string, lists: List[], now: string, defaults: Partial<Draft> = {}): Draft {
  const draft: Draft = { title: '', due: '', priority: 'medium', list: FALLBACK_LIST, tags: [], ...defaults }
  const plain: string[] = []
  for (const word of text.trim().split(/\s+/)) {
    const value = word.slice(1).toLowerCase()
    const list = word[0] === '@' && value ? lists.find((l) => l.name.toLowerCase().replace(/\s+/g, '') === value) ?? lists.find((l) => l.name.toLowerCase().startsWith(value)) : undefined
    if (word[0] === '!' && LEVELS[value]) draft.priority = LEVELS[value]
    else if (list) draft.list = list.id
    else if (word[0] === '#' && /\p{L}/u.test(word) && cleanTag(word)) draft.tags = [...new Set([...draft.tags, cleanTag(word)])].slice(0, 8)
    else plain.push(word)
  }
  const last = plain.at(-1)?.toLowerCase() ?? ''
  const due = readDay(last, now)
  if (due && plain.length > 1) {
    draft.due = due
    plain.pop()
    if (/^(on|by|due)$/i.test(plain.at(-1) ?? '') && plain.length > 1) plain.pop()
  }
  return { ...draft, title: plain.join(' ') }
}
function readDay(word: string, now: string): string {
  if (word === 'today') return now
  if (word === 'tomorrow') return addDays(now, 1)
  if (isValidDate(word)) return word
  const day = word.length >= 3 ? DAYS.findIndex((d) => d === word || d.slice(0, 3) === word) : -1
  // The next such day, never today.
  return day < 0 ? '' : addDays(now, (day - toDate(now).getDay() + 7) % 7 || 7)
}

/* ------------------------------------------------------------ statistics */
export function completedPerDay(tasks: Task[], now: string, days: number): { day: string; count: number }[] {
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(now, i - days + 1)
    return { day, count: tasks.filter((t) => t.completedOn === day).length }
  })
}
/** Days in a row with something finished. Today does not break it before the day is over. */
export function streak(tasks: Task[], now: string): number {
  const days = new Set(tasks.map((t) => t.completedOn))
  let day = days.has(now) ? now : addDays(now, -1)
  let count = 0
  while (days.has(day)) {
    count++
    day = addDays(day, -1)
  }
  return count
}
/** Share of finished tasks that met their date, or null when none had one. */
export function onTimeRate(tasks: Task[]): number | null {
  const dated = tasks.filter((t) => t.completedOn && t.due)
  return dated.length ? dated.filter((t) => t.completedOn! <= t.due).length / dated.length : null
}
/** Today's work: what is due or overdue, plus what was finished today. */
export function dayProgress(tasks: Task[], now: string) {
  const done = tasks.filter((t) => t.completedOn === now).length
  const open = tasks.filter((t) => t.status !== 'done' && t.due && t.due <= now).length
  return { done, total: done + open, ratio: done + open ? done / (done + open) : 0 }
}
