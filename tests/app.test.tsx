import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../src/App'
import { KEY, exampleFolio, loadFolio, toBackup } from '../src/domain/files'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 17, 9) })
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
const start = (path = '/', example = true) => {
  if (example) localStorage.setItem(KEY, toBackup(exampleFolio('2026-12-17')))
  window.location.hash = path
  render(<App />)
  return userEvent.setup()
}

it('adds the first task from one line', async () => {
  const user = start('/', false)
  const input = screen.getByLabelText('Add a task for today')
  await user.click(screen.getByRole('button', { name: 'Add' }))
  expect(input).toHaveAccessibleDescription('Type what needs doing first.')
  await user.type(input, 'Read chapter 3 tomorrow !high #exam @study{Enter}')
  expect(loadFolio().tasks).toMatchObject([{ title: 'Read chapter 3', due: '2026-12-18', priority: 'high', list: 'study', tags: ['exam'] }])
  expect(input).toHaveValue('')
})

it('completes a task, updates the day, and can undo', async () => {
  const user = start()
  expect(screen.getByRole('img', { name: '2 of 6 tasks done today' })).toBeInTheDocument()
  await user.click(screen.getByRole('checkbox', { name: 'Done: Book a dentist appointment' }))
  expect(screen.getByRole('img', { name: '3 of 6 tasks done today' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Undo' }))
  expect(screen.getByRole('img', { name: '2 of 6 tasks done today' })).toBeInTheDocument()
})

it('edits a task and refuses an empty title', async () => {
  const user = start('/tasks')
  await user.click(screen.getByRole('button', { name: 'Edit Buy groceries' }))
  const form = within(screen.getByRole('dialog'))
  const title = form.getByLabelText('Title')
  await user.clear(title)
  await user.click(form.getByRole('button', { name: 'Save' }))
  expect(title).toHaveFocus()
  expect(title).toHaveAccessibleDescription('Give the task a title.')
  await user.type(title, 'Buy fruit')
  await user.selectOptions(form.getByLabelText('Status'), 'Done')
  await user.click(form.getByRole('button', { name: 'Save' }))
  expect(loadFolio().tasks.find((t) => t.title === 'Buy fruit')).toMatchObject({ status: 'done', completedOn: '2026-12-17' })
})

it('searches and filters', async () => {
  const user = start('/tasks')
  await user.selectOptions(screen.getByLabelText('Tag'), 'exam')
  expect(screen.getByText('3 tasks')).toBeInTheDocument()
  await user.type(screen.getByRole('searchbox'), 'last year')
  expect(screen.getByText('1 task')).toBeInTheDocument()
  await user.type(screen.getByRole('searchbox'), 'zzz')
  expect(screen.getByText('Nothing matches these filters.')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Clear filters' }))
  expect(screen.getByText('13 tasks')).toBeInTheDocument()
})

it('offers dragging only in manual order', async () => {
  const user = start('/tasks')
  expect(screen.getAllByRole('button', { name: /^Reorder/ }).length).toBeGreaterThan(5)
  await user.selectOptions(screen.getByLabelText('Sort'), 'By due date')
  expect(screen.queryByRole('button', { name: /^Reorder/ })).not.toBeInTheDocument()
})

it('adds a task on the chosen calendar day', async () => {
  const user = start('/calendar')
  await user.click(screen.getByRole('button', { name: /^Wednesday, December 30/ }))
  await user.type(screen.getByLabelText('Add a task for this day'), 'Dinner{Enter}')
  expect(loadFolio().tasks.at(-1)).toMatchObject({ title: 'Dinner', due: '2026-12-30' })
  expect(screen.getByRole('button', { name: 'Wednesday, December 30, 1 open task' })).toBeInTheDocument()
})

it('creates and deletes a list', async () => {
  const user = start('/lists/work')
  await user.click(screen.getByRole('button', { name: 'New list' }))
  await user.type(screen.getByLabelText('Name'), 'work')
  await user.click(screen.getByRole('button', { name: 'Add list' }))
  expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(/already have/)
  await user.clear(screen.getByLabelText('Name'))
  await user.type(screen.getByLabelText('Name'), 'Garden')
  await user.click(screen.getByRole('button', { name: 'Add list' }))
  expect(screen.getByRole('link', { name: /Garden/ })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Edit list Work' }))
  await user.click(screen.getByRole('button', { name: 'Delete list' }))
  expect(loadFolio().tasks.some((t) => t.list === 'work')).toBe(false)
  expect(loadFolio().tasks).toHaveLength(27)
})

it('restores a backup and explains a wrong file', async () => {
  const user = start('/progress', false)
  const input = screen.getByLabelText('Backup file', { selector: 'input' })
  await user.upload(input, new File(['{}'], 'x.json', { type: 'application/json' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('not a Taskfolio backup')
  await user.upload(input, new File([toBackup(exampleFolio('2026-12-17'))], 'b.json', { type: 'application/json' }))
  await user.click(await screen.findByRole('button', { name: 'Replace my tasks' }))
  expect(loadFolio().tasks).toHaveLength(27)
})
