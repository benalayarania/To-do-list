# TASKFOLIO — Study & Work Planner

A browser-based task planner for studying and working. Create tasks with priorities and due dates, filter and sort them, track progress, and pick a visual theme.

## Features

- Add, edit, complete and delete tasks
- Priority levels (low / medium / high) and due dates
- Category filtering, status filtering (all / active / completed) and sorting
- Progress and statistics summary
- Multiple visual themes (including a dark theme)
- Interactive 3D hero background (Three.js) and a confetti celebration effect

## Technologies

- HTML5, CSS3, vanilla JavaScript
- [Three.js](https://threejs.org/) r128 (loaded from cdnjs)
- Google Fonts

## Getting started

```bash
git clone https://github.com/benalayarania/To-do-list.git
cd To-do-list
```

Open `index.html` in a browser, or serve it locally with `python -m http.server 8080`. An internet connection is needed for the CDN-hosted libraries and fonts.

## Project structure

```
.
├── index.html   # Markup, styles and application logic
└── README.md
```

## Known limitations / future improvements

- Tasks are kept in memory only and are **not persisted** — a page reload resets the list. Saving to `localStorage` is the natural next step.
- Single-file architecture; splitting markup, styles and scripts would help maintainability
- No automated tests yet

## Author

Rania Ben Alaya — [@benalayarania](https://github.com/benalayarania)
