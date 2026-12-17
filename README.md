# Taskfolio: study and work planner

Plan tasks by day, list, board or calendar. Runs entirely in your browser, with no account and no server.

**Live demo: https://benalayarania.github.io/To-do-list/** (choose "Explore with example tasks" to see it filled in)

![Today view with progress, tasks and the week ahead](docs/today.png)

## Features

- **Quick add in one line**: `Read chapter 3 tomorrow !high #exam @study` sets the date, priority, tag and list, with a preview while you type
- **Today**: overdue tasks, today's tasks, progress of the day and the next seven days
- **Board** with three columns, and **lists** you can reorder: drag with the mouse, by touch or with the keyboard
- **Calendar** by month, where you can add a task to any day
- **Progress**: tasks finished per day, days in a row, share done on time
- **Lists, tags, priorities, dates and notes**, with search, filters and sorting
- **Undo** for adding, editing, finishing, moving between columns and deleting
- **Light and dark themes**, backup export and import
- **Responsive and accessible**: phone to desktop, keyboard use, screen reader labels

| Board | Calendar | Phone |
|---|---|---|
| ![Board](docs/board.png) | ![Calendar](docs/calendar.png) | ![Phone layout](docs/phone.png) |

The pictures show invented example tasks.

## Technologies

React 19, TypeScript, Vite, [dnd-kit](https://dndkit.com) for accessible drag and drop, plain CSS, Vitest and Testing Library.

## Getting started

Node.js 20.19 or newer.

```bash
git clone https://github.com/benalayarania/To-do-list.git
cd To-do-list
npm install
npm run dev      # development server
npm test         # tests
npm run build    # production files in dist/
```

## Quick add

| Type | Meaning |
|---|---|
| `today`, `tomorrow`, `friday`, `2027-01-05` as the last word | due date |
| `!high`, `!medium`, `!low` (or `!1`, `!2`, `!3`) | priority |
| `#exam` | tag |
| `@study` | list; the start of its name is enough |

Anything that is not recognised stays in the title, so "Plan Monday meeting" and "Fix issue #42" are safe.

## Project structure

```
src/
├── domain/       rules without any interface code
│   ├── model.ts     tasks, dates, quick add, order, filters, statistics
│   └── files.ts     storage, backup, version 2 conversion, example tasks
├── store/        application state, undo, theme
├── pages/        Today, Tasks, Board, Calendar, Progress
├── ui/           task row and form, quick add, dialog, messages
└── lib/          address handling and forms
tests/            rules and user journeys
```

## Tests

`npm test` runs 36 tests: quick add, moving, filters, dates, statistics, storage, and journeys through the interface. GitHub runs them on every push. Dragging was also checked in Chrome with the mouse and with the keyboard.

## Privacy and limitations

- Tasks live in this browser's `localStorage`. There is no synchronisation between devices, and clearing the browser's data erases them.
- No reminders or notifications.
- Days and quick-add words are in English.

## Future improvements

- Repeating tasks and subtasks
- Installable, offline version with reminders

The original version is kept in the [`original-version`](https://github.com/benalayarania/To-do-list/tree/original-version) branch. Its saved tasks are converted automatically.

## License and author

[MIT License](LICENSE). Rania Ben Alaya, [@benalayarania](https://github.com/benalayarania)
