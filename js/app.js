(function () {
  "use strict";
  var L = window.TaskLogic, e = L.escapeHtml;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "taskfolio_tasks_v2";
  var CAT = { study: "Study", work: "Work", personal: "Personal" };

  function todayIso() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  var tasks = load(), filter = { status: "all", category: "all", query: "" }, sortMode = "manual", editingId = null, dragId = null;

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (Array.isArray(s)) return s.filter(function (t) { return t && typeof t.text === "string"; });
    } catch (err) { /* ignore */ }
    var t = todayIso();
    return [
      { id: uid(), text: "Create tasks effortlessly", done: false, priority: "medium", category: "personal", due: "" },
      { id: uid(), text: "Prepare for the exam", done: false, priority: "high", category: "study", due: t },
      { id: uid(), text: "Send the weekly report", done: false, priority: "medium", category: "work", due: "" },
      { id: uid(), text: "Mark completed tasks", done: true, priority: "low", category: "personal", due: "" }
    ];
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(tasks)); } catch (err) { toast("Storage unavailable: tasks won't be kept."); } }
  function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove("show"); }, 2600); }

  /* theme */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    $("themeBtn").setAttribute("aria-pressed", t === "dark");
    try { localStorage.setItem("taskfolio_theme", t); } catch (err) { /* ignore */ }
  }
  var st = null; try { st = localStorage.getItem("taskfolio_theme"); } catch (err) { /* ignore */ }
  applyTheme(st || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("themeBtn").addEventListener("click", function () { applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"); });

  /* render */
  function visible() { return L.sortTasks(L.filterTasks(tasks, filter), sortMode); }
  function render() {
    var list = visible(), today = todayIso();
    $("list").innerHTML = list.map(function (t) {
      var editing = t.id === editingId;
      var due = L.formatDue(t.due, today), late = L.isOverdue(t, today);
      return '<li class="task' + (t.done ? " done" : "") + '" data-id="' + t.id + '" draggable="' + (sortMode === "manual" && !editing) + '">' +
        '<span class="handle" aria-hidden="true" title="Drag to reorder">⋮⋮</span>' +
        '<input type="checkbox" ' + (t.done ? "checked " : "") + 'aria-label="Mark ' + e(t.text) + ' as done">' +
        '<div class="body">' + (editing
          ? '<input class="edit-input" value="' + e(t.text) + '" maxlength="120" aria-label="Edit task">'
          : '<span class="text">' + e(t.text) + "</span>") +
        '<div class="meta"><span class="tag ' + t.priority + '">' + t.priority + '</span><span class="tag">' + e(CAT[t.category] || t.category) + "</span>" +
        (due ? '<span class="tag' + (late ? " late" : "") + '">' + (late ? "Overdue · " : "") + e(due) + "</span>" : "") + "</div></div>" +
        '<button class="icon" type="button" data-act="' + (editing ? "save" : "edit") + '" aria-label="' + (editing ? "Save" : "Edit") + " " + e(t.text) + '">' + (editing ? "✓" : "✎") + "</button>" +
        '<button class="icon" type="button" data-act="del" aria-label="Delete ' + e(t.text) + '">×</button></li>';
    }).join("");
    $("empty").hidden = list.length > 0;
    var p = L.progress(tasks);
    $("barFill").style.width = p.percent + "%";
    $("progressText").textContent = p.done + " of " + p.total + " done (" + p.percent + "%)";
    var ed = document.querySelector(".edit-input"); if (ed) { ed.focus(); ed.setSelectionRange(ed.value.length, ed.value.length); }
  }

  /* add */
  $("addForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var text = $("taskText").value.trim(), err = $("err");
    if (!text) { err.textContent = "Please type a task first."; $("taskText").focus(); return; }
    err.textContent = "";
    tasks.push({ id: uid(), text: text, done: false, priority: $("taskPriority").value, category: $("taskCat").value, due: $("taskDue").value });
    $("taskText").value = ""; $("taskDue").value = "";
    save(); render(); $("taskText").focus();
  });

  /* interactions */
  $("list").addEventListener("change", function (ev) {
    if (ev.target.type !== "checkbox") return;
    var t = byId(ev.target.closest(".task").dataset.id); if (!t) return;
    t.done = ev.target.checked; save(); render();
  });
  $("list").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-act]"); if (!b) return;
    var id = b.closest(".task").dataset.id, t = byId(id); if (!t) return;
    if (b.dataset.act === "del") { tasks = tasks.filter(function (x) { return x.id !== id; }); save(); render(); toast("Task deleted."); }
    else if (b.dataset.act === "edit") { editingId = id; render(); }
    else if (b.dataset.act === "save") commitEdit(id);
  });
  $("list").addEventListener("dblclick", function (ev) { var li = ev.target.closest(".task"); if (li && !ev.target.closest("button,input")) { editingId = li.dataset.id; render(); } });
  $("list").addEventListener("keydown", function (ev) {
    if (!ev.target.classList.contains("edit-input")) return;
    var id = ev.target.closest(".task").dataset.id;
    if (ev.key === "Enter") commitEdit(id);
    if (ev.key === "Escape") { editingId = null; render(); }
  });
  function commitEdit(id) {
    var input = document.querySelector(".edit-input"), t = byId(id);
    if (input && t && input.value.trim()) t.text = input.value.trim();
    editingId = null; save(); render();
  }
  function byId(id) { return tasks.filter(function (t) { return t.id === id; })[0]; }

  /* drag to reorder (manual order only) */
  $("list").addEventListener("dragstart", function (ev) {
    var li = ev.target.closest(".task"); if (!li) return;
    dragId = li.dataset.id; li.classList.add("dragging");
    ev.dataTransfer.effectAllowed = "move"; try { ev.dataTransfer.setData("text/plain", dragId); } catch (err) { /* ignore */ }
  });
  $("list").addEventListener("dragover", function (ev) {
    var li = ev.target.closest(".task"); if (!li || !dragId) return;
    ev.preventDefault(); $("list").querySelectorAll(".over").forEach(function (n) { n.classList.remove("over"); }); li.classList.add("over");
  });
  $("list").addEventListener("drop", function (ev) {
    var li = ev.target.closest(".task"); if (!li || !dragId) return;
    ev.preventDefault();
    var from = tasks.findIndex(function (t) { return t.id === dragId; }), to = tasks.findIndex(function (t) { return t.id === li.dataset.id; });
    tasks = L.move(tasks, from, to); dragId = null; save(); render();
  });
  $("list").addEventListener("dragend", function () { dragId = null; render(); });

  /* filters */
  document.querySelectorAll(".chip[data-status]").forEach(function (b) {
    b.addEventListener("click", function () {
      filter.status = b.dataset.status;
      document.querySelectorAll(".chip[data-status]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      render();
    });
  });
  $("catFilter").addEventListener("change", function () { filter.category = this.value; render(); });
  $("search").addEventListener("input", function () { filter.query = this.value.trim(); render(); });
  $("sortBy").addEventListener("change", function () { sortMode = this.value; render(); });

  render();
})();
