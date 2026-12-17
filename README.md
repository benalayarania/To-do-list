# TASKFOLIO — Study & Work Planner

A browser-based task planner for studying and working. Create tasks with priorities and due dates, filter and sort them, track progress, and pick a visual theme.

## Features

- Add, edit (double-click or the pencil), complete and delete tasks
- Priority levels (low / medium / high), categories and due dates, with "Today", "Tomorrow" and "Overdue" labels
- Status filter (all / active / done), category filter, search and sorting (manual, priority, due date)
- **Drag the handle to reorder** tasks (manual order)
- Progress bar and "x of y done"
- Glass card over a CSS/SVG mountain-and-lake scene, with a light and a dark scenery
- **Tasks are saved in your browser** (`localStorage`); nothing is uploaded
- Respects `prefers-reduced-motion`; unit tests for the list logic

The earlier version's Three.js hero, confetti effect and extra themes were removed in this redesign; the project now has no third-party scripts.

## Technologies

HTML5, CSS3, vanilla JavaScript (no build step), Google Fonts. Tests use Node's built-in runner.

## Getting started

```bash
git clone https://github.com/benalayarania/To-do-list.git
cd To-do-list
npm test        # runs the logic tests (Node 18+)
```

Open `index.html` in a browser, or serve it with `python -m http.server 8080`.

## Project structure

```
.
├── index.html
├── css/style.css
├── js/logic.js          # filter, sort, progress, reorder, due-date helpers
├── js/app.js            # UI and storage
├── tests/logic.test.js
└── package.json
```

## Known limitations / future improvements

- Drag-and-drop uses the HTML5 drag API, which is unreliable on touch screens; reordering on phones is not supported yet
- No cloud sync: data lives in one browser on one device
- The UI itself has no automated tests (the logic does)

## License

Released under the [MIT License](LICENSE).

## Author

Rania Ben Alaya — [@benalayarania](https://github.com/benalayarania)
