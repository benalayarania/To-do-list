import { beforeEach, describe, expect, it, vi } from 'vitest'
import { KEY, OLD_KEY, exampleFolio, loadFolio, parseFolio, saveFolio, toBackup } from '../src/domain/files'
import {
  DEFAULT_LISTS, NO_FILTER, addDays, addMonths, allTags, completedPerDay, dayProgress, dueLabel, emptyFolio, filterTasks, isOverdue, monthGrid,
  onTimeRate, parseQuickAdd, parseTags, place, sortTasks, streak, withStatus, withoutList, type Folio, type Task,
} from '../src/domain/model'

const NOW = '2026-12-17' // a Thursday
const task = (id: string, patch: Partial<Task> = {}): Task => ({ id, title: id, notes: '', status: 'todo', priority: 'medium', list: 'personal', tags: [], due: '', createdOn: NOW, completedOn: null, ...patch })
const folio = (...tasks: Task[]): Folio => ({ tasks, lists: DEFAULT_LISTS })
const ids = (tasks: Task[]) => tasks.map((t) => t.id).join('')

describe('quick add', () => {
  const read = (text: string, defaults = {}) => parseQuickAdd(text, DEFAULT_LISTS, NOW, defaults)
  it('reads everything at once', () => {
    expect(read('Read chapter 3 tomorrow !high #Exam @study')).toEqual({ title: 'Read chapter 3', due: '2026-12-18', priority: 'high', list: 'study', tags: ['exam'] })
  })
  it('accepts details in any order, and short list names', () => {
    expect(read('!low @wo Call the bank #money friday')).toMatchObject({ title: 'Call the bank', due: '2026-12-18', priority: 'low', list: 'work', tags: ['money'] })
  })
  it.each([['today', NOW], ['thursday', '2026-12-24'], ['mon', '2026-12-21'], ['2027-01-05', '2027-01-05']])('understands %s', (word, due) => expect(read(`Task ${word}`).due).toBe(due))
  it('drops the small word before a day', () => expect(read('Pay rent by monday')).toMatchObject({ title: 'Pay rent', due: '2026-12-21' }))
  it('leaves ordinary text alone', () => {
    expect(read('Plan Monday meeting')).toMatchObject({ title: 'Plan Monday meeting', due: '' })
    expect(read('Tomorrow')).toMatchObject({ title: 'Tomorrow', due: '' })
    expect(read('Fix issue #42 !now @nobody')).toMatchObject({ title: 'Fix issue #42 !now @nobody', tags: [], list: 'personal', priority: 'medium' })
  })
  it('uses the defaults of the page, unless the text says otherwise', () => {
    expect(read('A', { due: NOW, list: 'work' })).toMatchObject({ due: NOW, list: 'work' })
    expect(read('A tomorrow @study', { due: NOW, list: 'work' })).toMatchObject({ due: '2026-12-18', list: 'study' })
  })
  it('has no title without words', () => expect(read('  !high #x ').title).toBe(''))
})

describe('dates', () => {
  it('builds whole weeks from Monday', () => {
    const grid = monthGrid('2026-12')
    expect([grid[0], grid.at(-1), grid.length]).toEqual(['2026-11-30', '2027-01-03', 35])
    expect(monthGrid('2027-02')).toHaveLength(28) // starts on a Monday and has 28 days
    for (const m of ['2026-03', '2026-10', '2028-02']) expect(new Set(monthGrid(m)).size % 7).toBe(0)
  })
  it('crosses years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('names near dates', () => {
    expect([0, 1, -1, 3, 30].map((d) => dueLabel(addDays(NOW, d), NOW))).toEqual(['Today', 'Tomorrow', 'Yesterday', 'Sunday', 'Jan 16, 2027'])
  })
})

describe('moving tasks', () => {
  const list = [task('a'), task('b'), task('c'), task('d')]
  it('places before and after', () => {
    expect(ids(place(list, 'd', { before: 'b' }, NOW))).toBe('adbc')
    expect(ids(place(list, 'a', { after: 'c' }, NOW))).toBe('bcad')
    expect(ids(place(list, 'b', {}, NOW))).toBe('acdb')
  })
  it('ignores impossible moves', () => {
    expect(place(list, 'x', { before: 'a' }, NOW)).toBe(list)
    expect(place(list, 'a', { before: 'a' }, NOW)).toBe(list)
  })
  it('records and clears the completion day with the status', () => {
    const done = place(list, 'a', { status: 'done' }, NOW).find((t) => t.id === 'a')!
    expect(done).toMatchObject({ status: 'done', completedOn: NOW })
    expect(withStatus(done, 'doing', NOW).completedOn).toBeNull()
    expect(withStatus(done, 'done', '2027-01-01').completedOn).toBe(NOW)
  })
})

describe('finding and ordering', () => {
  const f = folio(
    task('a', { title: 'Résumé', due: '2026-12-20', priority: 'low' }), task('b', { title: 'Task 10', tags: ['exam'], list: 'study', priority: 'high' }),
    task('c', { title: 'Task 9', due: NOW }), task('d', { status: 'done', title: 'Old', notes: 'secret' }),
  )
  it('filters and combines', () => {
    expect(ids(filterTasks(f, NO_FILTER))).toBe('abc')
    expect(ids(filterTasks(f, { ...NO_FILTER, show: 'all' }))).toBe('abcd')
    expect(ids(filterTasks(f, { ...NO_FILTER, query: 'resume' }))).toBe('a')
    expect(ids(filterTasks(f, { ...NO_FILTER, query: 'study #exam' }))).toBe('b')
    expect(ids(filterTasks(f, { ...NO_FILTER, show: 'done', query: 'secret' }))).toBe('d')
    expect(ids(filterTasks(f, { ...NO_FILTER, tag: 'exam', priority: 'low' }))).toBe('')
  })
  it('sorts with undated tasks last', () => {
    const open = filterTasks(f, NO_FILTER)
    expect(ids(sortTasks(open, 'due'))).toBe('cab')
    expect(ids(sortTasks(open, 'priority'))).toBe('bca')
    expect(ids(sortTasks(open, 'title'))).toBe('acb')
    expect(ids(sortTasks(open, 'manual'))).toBe('abc')
  })
  it('cleans tags', () => {
    expect(parseTags('Exam, #Math  exam !? été')).toEqual(['exam', 'math', 'été'])
    expect(allTags([task('x', { tags: ['b', 'a'] }), task('y', { tags: ['a'] })])).toEqual(['a', 'b'])
  })
  it('knows what is overdue', () => {
    expect(isOverdue(task('x', { due: '2026-12-16' }), NOW)).toBe(true)
    expect(isOverdue(task('x', { due: NOW }), NOW)).toBe(false)
    expect(isOverdue(task('x', { due: '2026-01-01', status: 'done' }), NOW)).toBe(false)
  })
})

describe('statistics', () => {
  const done = (back: number, due = '') => task(`d${back}${due}`, { status: 'done', completedOn: addDays(NOW, -back), due })
  it('counts days in a row, and does not break before today ends', () => {
    expect(streak([done(0), done(1), done(2), done(4)], NOW)).toBe(3)
    expect(streak([done(1), done(2)], NOW)).toBe(2)
    expect(streak([done(2)], NOW)).toBe(0)
  })
  it('measures punctuality only with dates', () => {
    expect(onTimeRate([done(0)])).toBeNull()
    expect(onTimeRate([done(0, NOW), done(0, '2026-12-16')])).toBe(0.5)
  })
  it('summarises the day and the last days', () => {
    expect(dayProgress([done(0), done(1), task('a', { due: NOW }), task('b', { due: '2026-12-01' }), task('c', { due: '2027-01-01' })], NOW)).toEqual({ done: 1, total: 3, ratio: 1 / 3 })
    expect(dayProgress([], NOW).ratio).toBe(0)
    expect(completedPerDay([done(0), done(6)], NOW, 7).map((d) => d.count)).toEqual([1, 0, 0, 0, 0, 0, 1])
  })
})

it('moves the tasks of a deleted list, and keeps Personal', () => {
  const f = folio(task('a', { list: 'work' }))
  expect(withoutList(f, 'work')).toEqual({ lists: DEFAULT_LISTS.filter((l) => l.id !== 'work'), tasks: [task('a')] })
  expect(withoutList(f, 'personal')).toBe(f)
})

describe('storage', () => {
  beforeEach(() => localStorage.clear())
  it('restores exactly what it saved', () => {
    const f = exampleFolio(NOW)
    expect(parseFolio(JSON.parse(toBackup(f)))).toEqual(f)
    saveFolio(f)
    expect(loadFolio()).toEqual(f)
  })
  it('converts version 2 tasks', () => {
    localStorage.setItem(OLD_KEY, JSON.stringify([{ id: 'x', text: 'Old task', done: true, priority: 'high', category: 'study', due: '2026-12-01' }]))
    expect(loadFolio().tasks[0]).toMatchObject({ title: 'Old task', status: 'done', completedOn: null, priority: 'high', list: 'study', due: '2026-12-01' })
  })
  it('repairs or drops damaged entries', () => {
    const f = parseFolio({ tasks: [null, { id: 'a' }, { id: 'b', title: 'B', status: '?', priority: 5, due: '2026-99-99', list: 'gone', tags: 'x' }, { id: 'b', title: 'Twin' }], lists: [{ id: 'l', name: 'L', color: 'url(x)' }] })!
    expect(f.tasks).toHaveLength(1)
    expect(f.tasks[0]).toMatchObject({ title: 'B', status: 'todo', priority: 'medium', due: '', list: 'personal', tags: [] })
    expect(f.lists.map((l) => [l.id, l.color])).toEqual([['l', 'green'], ['personal', 'green']])
  })
  it('refuses other data and survives broken storage', () => {
    for (const bad of [null, 1, 'x', {}, { tasks: 'x' }]) expect(parseFolio(bad)).toBeNull()
    localStorage.setItem(KEY, '{oops')
    expect(loadFolio()).toEqual(emptyFolio())
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full') })
    expect(saveFolio(emptyFolio())).toBe(false)
    spy.mockRestore()
  })
})
