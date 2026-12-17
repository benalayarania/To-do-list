(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TaskLogic = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var WEIGHT = { high: 0, medium: 1, low: 2 };
  function filterTasks(tasks, f) {
    return tasks.filter(function (t) {
      if (f.status === "active" && t.done) return false;
      if (f.status === "done" && !t.done) return false;
      if (f.category && f.category !== "all" && t.category !== f.category) return false;
      if (f.query && t.text.toLowerCase().indexOf(f.query.toLowerCase()) === -1) return false;
      return true;
    });
  }
  function sortTasks(tasks, mode) {
    if (mode === "manual") return tasks.slice();
    var copy = tasks.slice();
    copy.sort(function (a, b) {
      if (mode === "priority") return WEIGHT[a.priority] - WEIGHT[b.priority];
      if (mode === "due") {
        if (!a.due && !b.due) return 0;
        if (!a.due) return 1;
        if (!b.due) return -1;
        return a.due < b.due ? -1 : a.due > b.due ? 1 : 0;
      }
      return 0;
    });
    return copy;
  }
  function progress(tasks) {
    var done = tasks.filter(function (t) { return t.done; }).length;
    return { total: tasks.length, done: done, percent: tasks.length ? Math.round(done / tasks.length * 100) : 0 };
  }
  function isOverdue(task, todayIso) { return !task.done && !!task.due && task.due < todayIso; }
  function move(list, from, to) {
    if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list.slice();
    var copy = list.slice(), item = copy.splice(from, 1)[0];
    copy.splice(to, 0, item);
    return copy;
  }
  function formatDue(due, todayIso) {
    if (!due) return "";
    if (due === todayIso) return "Today";
    var d = new Date(due + "T00:00:00"), t = new Date(todayIso + "T00:00:00");
    var diff = Math.round((d - t) / 86400000);
    if (diff === 1) return "Tomorrow";
    if (diff === -1) return "Yesterday";
    return d.toLocaleDateString("en", { day: "numeric", month: "short" });
  }
  function escapeHtml(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  return { filterTasks: filterTasks, sortTasks: sortTasks, progress: progress, isOverdue: isOverdue, move: move, formatDue: formatDue, escapeHtml: escapeHtml };
});
