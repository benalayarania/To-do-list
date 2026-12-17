const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../js/logic.js");

const T = [
  { id: 1, text: "Read chapter 3", done: false, priority: "low", category: "study", due: "2026-12-20" },
  { id: 2, text: "Send report", done: true, priority: "high", category: "work", due: "2026-12-10" },
  { id: 3, text: "Gym", done: false, priority: "medium", category: "personal", due: "" },
  { id: 4, text: "Study for exam", done: false, priority: "high", category: "study", due: "2026-12-18" },
];
test("filter by status", () => {
  assert.deepEqual(L.filterTasks(T, { status: "active" }).map((t) => t.id), [1, 3, 4]);
  assert.deepEqual(L.filterTasks(T, { status: "done" }).map((t) => t.id), [2]);
  assert.equal(L.filterTasks(T, { status: "all" }).length, 4);
});
test("filter by category and query (case-insensitive)", () => {
  assert.deepEqual(L.filterTasks(T, { status: "all", category: "study" }).map((t) => t.id), [1, 4]);
  assert.deepEqual(L.filterTasks(T, { status: "all", query: "STUDY" }).map((t) => t.id), [4]);
});
test("sort by priority and due, manual keeps order, input untouched", () => {
  assert.deepEqual(L.sortTasks(T, "priority").map((t) => t.id), [2, 4, 3, 1]);
  assert.deepEqual(L.sortTasks(T, "due").map((t) => t.id), [2, 4, 1, 3]);
  assert.deepEqual(L.sortTasks(T, "manual").map((t) => t.id), [1, 2, 3, 4]);
  assert.equal(T[0].id, 1);
});
test("progress", () => {
  assert.deepEqual(L.progress(T), { total: 4, done: 1, percent: 25 });
  assert.deepEqual(L.progress([]), { total: 0, done: 0, percent: 0 });
});
test("isOverdue ignores done and undated tasks", () => {
  assert.equal(L.isOverdue(T[0], "2026-12-21"), true);
  assert.equal(L.isOverdue(T[1], "2026-12-21"), false);
  assert.equal(L.isOverdue(T[2], "2026-12-21"), false);
});
test("move reorders without mutating and ignores bad indexes", () => {
  assert.deepEqual(L.move([1, 2, 3, 4], 0, 2), [2, 3, 1, 4]);
  assert.deepEqual(L.move([1, 2, 3], 5, 0), [1, 2, 3]);
});
test("formatDue", () => {
  assert.equal(L.formatDue("2026-12-17", "2026-12-17"), "Today");
  assert.equal(L.formatDue("2026-12-18", "2026-12-17"), "Tomorrow");
  assert.equal(L.formatDue("", "2026-12-17"), "");
});
test("escapeHtml", () => assert.equal(L.escapeHtml("<script>"), "&lt;script&gt;"));
