// Teacher view data: summaries, filters and CSV export, worked out from what store.js saves.
// No DOM here, so tests/features.js can check it. Works in the browser (window.TeacherData) and in Node.

(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./secured.js"), require("./certificates.js"), require("./paste-details.js"));
  else root.TeacherData = factory(root.Secured, root.Certificates, root.PasteDetails); // teacher.html loads these first
})(typeof self !== "undefined" ? self : this, function (Secured, Certificates, PasteDetails) {

  const FAILS_IN_A_ROW_ALERT = 2;
  const TOP_FAILED_TASKS = 10;
  const BUTTON_NAMES = { "too-easy": "This is too easy", "too-hard": "This is way too hard" };
  const PLACEMENT_STATUS = {
    done: "Done", "in-progress": "Taking it now", pending: "Not taken yet", skipped: "Skipped (level set in test mode)",
    "not-taken": "Started before placement",
  };

  // ---------- Gathering ----------
  // data = { students: { id: { name } }, progress: { id: progress }, attempts: [...], levelLog, buttonLog, placementLog, units }
  function collect(Store, units) {
    const students = Store.students();
    const progress = {};
    let attempts = [];
    for (const id of Object.keys(students)) {
      progress[id] = Store.loadProgress(id);
      attempts = attempts.concat(Store.attempts(id));
    }
    return { students, progress, attempts, levelLog: Store.levelLog(), buttonLog: Store.buttonLog(), placementLog: Store.placementLog(), units };
  }

  const nameOf = (data, id) => (data.students[id] || { name: "(removed)" }).name;
  const placementStatus = (st) => (st && st.placement && st.placement.status) || "not-taken";
  const byTimeDesc = (a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0);
  const count = (map, key) => { map[key] = (map[key] || 0) + 1; };
  const topKey = (map) => Object.keys(map).sort((a, b) => map[b] - map[a] || a.localeCompare(b))[0] || "";

  // ---------- Overview ----------
  function unitCell(st) {
    if (!st) return { started: false };
    const status = placementStatus(st);
    const used = st.buttonsUsed || {};
    return {
      started: true,
      level: st.level,
      placementToDo: Secured.placementToDo(st), // the quick check isn't finished: "Placement to do", never a level
      placementStatus: status,
      placementStart: status === "done" ? st.placement.startLevel : null,
      complete: !!(st.passedTop || st.completedTop),
      tooEasy: !!used["too-easy"],
      tooHard: !!used["too-hard"],
      failsInARow: st.failsInARow || 0,
      alert: (st.failsInARow || 0) >= FAILS_IN_A_ROW_ALERT,
      currentTaskId: (st.current && st.current.taskId) || null,
    };
  }

  // One row per student, with a cell per unit.
  function overviewRows(data) {
    return Object.entries(data.students).map(([id, s]) => {
      const units = (data.progress[id] || { units: {} }).units || {};
      return { studentId: id, name: s.name, cells: Object.fromEntries(data.units.map((u) => [u.id, unitCell(units[u.id])])) };
    });
  }

  // key is "name" or a unit id (sorted by level; units not started come first).
  function sortOverview(rows, key, dir) {
    const val = (r) => (key === "name" ? r.name.toLowerCase() : r.cells[key] && r.cells[key].started ? r.cells[key].level : -1);
    return rows.slice().sort((a, b) => {
      const x = val(a), y = val(b);
      if (x < y) return -dir;
      if (x > y) return dir;
      return a.name.localeCompare(b.name);
    });
  }

  const filterByName = (rows, text) => {
    const q = (text || "").trim().toLowerCase();
    return q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows;
  };

  // ---------- Per-task and per-misconception statistics ----------
  // Only Check presses count here (skips are not attempts).
  const checks = (data) => data.attempts.filter((a) => (a.kind || "attempt") === "attempt");
  const failed = (data) => checks(data).filter((a) => a.result === "fail");

  function taskStats(data) {
    const stats = {};
    for (const a of checks(data)) {
      const s = stats[a.taskId] || (stats[a.taskId] = { taskId: a.taskId, unit: a.unit, attempts: 0, fails: 0, unmatched: 0, categories: {}, misconceptions: {}, students: new Set() });
      s.attempts += 1;
      s.students.add(a.studentId);
      if (a.result !== "fail") continue;
      s.fails += 1;
      if (a.category) count(s.categories, a.category);
      const ms = a.misconceptions || [];
      if (!ms.length) s.unmatched += 1;
      ms.forEach((m) => count(s.misconceptions, m));
    }
    return Object.values(stats).map((s) => Object.assign(s, {
      failRate: s.attempts ? s.fails / s.attempts : 0,
      unmatchedRate: s.fails ? s.unmatched / s.fails : 0,
      topCategory: topKey(s.categories),
      topMisconception: topKey(s.misconceptions),
      studentCount: s.students.size,
    }));
  }

  function misconceptionStats(data, misconceptions) {
    const names = Object.fromEntries((misconceptions || []).map((m) => [m.id, m.name]));
    const tasks = Object.fromEntries(taskStats(data).map((s) => [s.taskId, s]));
    const stats = {};
    for (const a of failed(data)) {
      for (const m of a.misconceptions || []) {
        const s = stats[m] || (stats[m] = { id: m, name: names[m] || m, attempts: 0, students: new Set(), tasks: {} });
        s.attempts += 1;
        s.students.add(a.studentId);
        count(s.tasks, a.taskId);
      }
    }
    return Object.values(stats).map((s) => {
      const ts = Object.keys(s.tasks).map((id) => tasks[id]).filter(Boolean);
      const tried = ts.reduce((n, t) => n + t.attempts, 0);
      return Object.assign(s, {
        studentIds: [...s.students].sort(),
        studentCount: s.students.size,
        taskList: Object.entries(s.tasks).sort((x, y) => y[1] - x[1]).map(([taskId, n]) => ({ taskId, matches: n })),
        failRate: tried ? ts.reduce((n, t) => n + t.fails, 0) / tried : 0,
      });
    }).sort((a, b) => b.attempts - a.attempts || b.studentCount - a.studentCount || a.id.localeCompare(b.id));
  }

  // ---------- Quick look ----------
  function quickLook(data, misconceptions) {
    const rows = overviewRows(data);
    const struggling = [];
    const notStarted = [];
    for (const r of rows) {
      const missing = [];
      for (const u of data.units) {
        const c = r.cells[u.id];
        if (!c.started) missing.push(u.id);
        else if (c.alert) struggling.push({ studentId: r.studentId, name: r.name, unit: u.id, failsInARow: c.failsInARow, taskId: c.currentTaskId });
      }
      if (missing.length) notStarted.push({ studentId: r.studentId, name: r.name, units: missing });
    }
    const topFailedTasks = taskStats(data).filter((s) => s.fails > 0)
      .sort((a, b) => b.fails - a.fails || b.failRate - a.failRate || a.taskId.localeCompare(b.taskId)).slice(0, TOP_FAILED_TASKS);
    return { struggling, notStarted, topFailedTasks, topMisconceptions: misconceptionStats(data, misconceptions) };
  }

  // ---------- Detail log ----------
  // One row per attempt (every Check press and every skip) and per button use, newest first.
  function detailRows(data) {
    const rows = data.attempts.map((a) => ({
      id: a.id, at: a.at, studentId: a.studentId, name: nameOf(data, a.studentId), unit: a.unit, taskId: a.taskId,
      level: a.taskLevel, phase: a.phase || "", result: a.kind === "skip" ? "skipped" : a.kind === "hint" ? a.hintType || "hint" : a.result,
      category: a.category || "", misconceptions: a.misconceptions || [], hints: a.hints == null ? "" : a.hints, button: "",
      levelChange: a.levelBefore != null && a.levelAfter != null && a.levelBefore !== a.levelAfter ? a.levelBefore + " → " + a.levelAfter : "",
      code: a.code || "", output: a.output || "", expected: a.expected == null ? "" : a.expected,
      inputs: a.inputs || null, failedTest: a.failedTest == null ? "" : a.failedTest, assignmentId: a.assignmentId || "",
    }));
    for (const b of data.buttonLog) {
      rows.push({
        id: b.id, at: b.at, studentId: b.studentId, name: nameOf(data, b.studentId), unit: b.unit, taskId: b.taskId,
        level: b.from, phase: "practice", result: "button", category: "", misconceptions: [], hints: "",
        button: BUTTON_NAMES[b.button] || b.button, levelChange: b.from + " → " + b.to,
        code: "", output: "", expected: "", inputs: null, failedTest: "",
      });
    }
    return rows.sort(byTimeDesc);
  }

  // f = { student, unit, task, category, misconception } (empty means any). misconception "none": failed with no match.
  function filterDetail(rows, f) {
    return rows.filter((r) =>
      (!f.student || r.studentId === f.student) &&
      (!f.unit || r.unit === f.unit) &&
      (!f.task || r.taskId === f.task) &&
      (!f.category || r.category === f.category) &&
      (!f.misconception || (f.misconception === "none" ? r.result === "fail" && !r.misconceptions.length : r.misconceptions.includes(f.misconception))));
  }

  // ---------- Misconceptions page: the most-failed tasks ----------
  // For one unit (or every unit, unit null): this class's tasks with the most failed attempts, counting only the
  // class's own students (data.students). Each is taskStats' row: fails, attempts, failRate, topCategory, topMisconception.
  function mostFailedTasks(data, unit, max) {
    const mine = Object.assign({}, data, { attempts: data.attempts.filter((a) => a.studentId in data.students && (!unit || a.unit === unit)) });
    return taskStats(mine).filter((s) => s.fails > 0)
      .sort((a, b) => b.fails - a.fails || b.failRate - a.failRate || a.taskId.localeCompare(b.taskId)).slice(0, max || TOP_FAILED_TASKS);
  }

  // ---------- Workshop ----------
  // reviewCounts (optional): { taskId: how many of its unmatched attempts a "Needs review" rule matched, in the last 30
  // days } (review-rules.js countsByTask), shown as the per-task table's "Needs review" column.
  function workshop(data, misconceptions, tasksById, reviewCounts) {
    const failedRows = detailRows(data).filter((r) => r.result === "fail");
    const tasks = taskStats(data).filter((s) => s.fails > 0).map((s) => Object.assign(s, {
      hasVariants: !!(tasksById && tasksById[s.taskId] && (tasksById[s.taskId].buggy_variants || []).length),
      unmatchedAttempts: failedRows.filter((r) => r.taskId === s.taskId && !r.misconceptions.length),
      needsReview: (reviewCounts || {})[s.taskId] || 0,
    })).sort((a, b) => b.unmatched - a.unmatched || b.fails - a.fails || a.taskId.localeCompare(b.taskId));
    const ms = misconceptionStats(data, misconceptions).map((m) => Object.assign(m, { studentNames: m.studentIds.map((id) => nameOf(data, id)).sort() }));
    return { misconceptions: ms, tasks };
  }

  // ---------- The assignment builder (teacher.js) ----------
  // Only what goes into the form: the list is saved as task ids, as before.
  const BUILDER_MAX_TASKS = 10;
  const isPracticeTask = (t) => !(t.tags || []).includes("placement");
  const practiceTasks = (tasks, unit) => tasks.filter((t) => t.unit === unit && isPracticeTask(t));

  // The levels for count tasks spread across from..to (both included). With no more tasks than levels, task i (from 0)
  // gets level from + floor(i × (to − from) / (count − 1)), so the first is the lowest and the last the highest (5
  // across 1 to 10: 1, 3, 5, 7, 10); one task gets the lowest level. With more tasks than levels, task i gets level
  // from + floor(i × levels / count), so every level gets the same number of tasks, give or take one.
  function spreadLevels(from, to, count) {
    const lo = Math.min(from, to), hi = Math.max(from, to);
    const n = Math.max(1, Math.min(BUILDER_MAX_TASKS, Math.round(count) || 1));
    const levels = hi - lo + 1;
    if (n === 1) return [lo];
    if (n <= levels) return Array.from({ length: n }, (_, i) => lo + Math.floor((i * (hi - lo)) / (n - 1)));
    return Array.from({ length: n }, (_, i) => lo + Math.floor((i * levels) / n));
  }

  // Builds the list: one practice task of the unit (never a placement task, never one twice) per spread level, the
  // first in the bank's order. A level with no task left uses the nearest level that has one (inside the chosen range
  // first, then the lower level), and says so (note). Returns [{ id, task, wanted, level, note }].
  function buildSpread(tasks, unit, from, to, count) {
    const pool = practiceTasks(tasks, unit);
    const lo = Math.min(from, to), hi = Math.max(from, to);
    const used = new Set();
    const out = [];
    for (const wanted of spreadLevels(from, to, count)) {
      const free = (l) => pool.find((t) => t.level === l && !used.has(t.id));
      let task = free(wanted);
      let level = wanted;
      if (!task) {
        const near = [];
        for (let d = 1; d <= 9; d++) for (const l of [wanted - d, wanted + d]) if (l >= 1 && l <= 10) near.push({ l, d, outside: l < lo || l > hi });
        near.sort((a, b) => a.d - b.d || a.outside - b.outside || a.l - b.l);
        const hit = near.find((x) => free(x.l));
        if (!hit) continue; // the unit has no practice task left
        level = hit.l;
        task = free(level);
      }
      used.add(task.id);
      out.push({ id: task.id, task, wanted, level, note: level === wanted ? "" : "Level " + level + ": the unit has no other level " + wanted + " task" });
    }
    return out;
  }

  // "Change": the other practice tasks of the same unit at the same level as ids[index], not already in the list.
  function swapOptions(tasks, ids, index) {
    const t = tasks.find((x) => x.id === ids[index]);
    if (!t) return [];
    return practiceTasks(tasks, t.unit).filter((x) => x.level === t.level && !ids.includes(x.id));
  }

  // "Add a task": the unit's practice tasks not already in the list, by level then in the bank's order.
  const addOptions = (tasks, unit, ids) => practiceTasks(tasks, unit).filter((t) => !ids.includes(t.id))
    .map((t, i) => ({ t, i })).sort((a, b) => a.t.level - b.t.level || a.i - b.i).map((x) => x.t);

  // ---------- Class assignments ----------
  // For one assignment ({ id, task_ids }): per task, how many students tried it (any Check press or "Show me how")
  // and passed it, the checks and fails, and the most common failure category and misconception. struggled lists
  // the tried tasks with the most students who tried without passing, then the most fails per student.
  function assignmentStats(data, assignment) {
    const rows = data.attempts.filter((a) => a.assignmentId === assignment.id);
    const tasks = (assignment.task_ids || []).map((taskId) => {
      const mine = rows.filter((a) => a.taskId === taskId);
      const tried = new Set(mine.map((a) => a.studentId));
      const passed = new Set(mine.filter((a) => (a.kind || "attempt") === "attempt" && a.result === "pass").map((a) => a.studentId));
      const checksHere = mine.filter((a) => (a.kind || "attempt") === "attempt");
      const fails = checksHere.filter((a) => a.result === "fail");
      const categories = {};
      const misconceptions = {};
      for (const f of fails) {
        if (f.category) count(categories, f.category);
        (f.misconceptions || []).forEach((m) => count(misconceptions, m));
      }
      return {
        taskId, triedCount: tried.size, passedCount: passed.size, stuckCount: [...tried].filter((s) => !passed.has(s)).length,
        checks: checksHere.length, fails: fails.length, failsPerStudent: tried.size ? fails.length / tried.size : 0,
        showHow: mine.filter((a) => a.kind === "hint").length, topCategory: topKey(categories), topMisconception: topKey(misconceptions),
      };
    });
    const struggled = tasks.filter((t) => t.triedCount && (t.stuckCount || t.fails))
      .sort((a, b) => b.stuckCount - a.stuckCount || b.failsPerStudent - a.failsPerStudent || a.taskId.localeCompare(b.taskId));
    return { tasks, struggled, students: new Set(rows.map((a) => a.studentId)).size };
  }

  // ---------- Secured scores (the Students page) ----------
  // Each student's attempt records by unit, oldest first.
  function attemptsByStudentUnit(data) {
    const by = {};
    for (const a of data.attempts.slice().sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0))) {
      const s = by[a.studentId] || (by[a.studentId] = {});
      (s[a.unit] || (s[a.unit] = [])).push(a);
    }
    return by;
  }

  // A unit is placed once its placement test is done: the same rule as app.js needsPlacement (a placement still
  // pending or in progress). A unit with no placement test, or started before placement existed, counts as placed.
  const placed = (c) => c.started && !c.placementToDo; // secured.js placementToDo, the one rule
  // A unit's level as every teacher page and export shows it: "Placement to do" while its quick check isn't finished,
  // otherwise the level (a number). Not started: "".
  const levelShown = (c) => (!c || !c.started ? "" : c.placementToDo ? Secured.PLACEMENT_TO_DO : c.level);

  // The newest press of each level button ("This is too easy", "This is way too hard"), by student and unit, from
  // the button log (store.js logButton; button_use events in backend mode). unitCell's tooEasy and tooHard say
  // whether the student has pressed it (the unit's buttonsUsed); this gives the time of the press.
  function lastButtonPresses(data) {
    const last = {};
    for (const b of data.buttonLog || []) {
      const k = b.studentId + "|" + b.unit + "|" + b.button;
      if (!last[k] || b.at > last[k]) last[k] = b.at;
    }
    return last;
  }

  // The RAG group of a score: green (Secured, Fresh, Fading), amber (Revisit soon) or red (Revisit now).
  const ragOf = (score) => (score == null ? null : score >= 80 ? "green" : score >= 50 ? "amber" : "red");

  // The colour of a placed unit that isn't secured yet: its level (secured.js levelBand, the same rule as the
  // student's unit cards: 1-3 red, 4-6 amber, 7-9 green, 10 light green). { cls, label: "Level 8", rag }.
  const levelBand = (level) => Secured.levelBand(level);

  // The summary tiles on the Students page, in order. They count student-units (one student's one unit) across the
  // whole class, not students: every cell of the table below them is counted in at most one tile, by cellTileOf. Each
  // tile's colour is that cell's chip: the freshness ramp for a secured unit, the level ramp for a placed unit that
  // isn't secured, grey for a unit whose quick check isn't finished. A unit not started is in no tile.
  // Each tile has a row (prompt 25): the Students page shows them in two labelled rows, SUMMARY_ROWS: the four
  // freshness tiles, then the five level tiles (Placement to do last).
  const SUMMARY_TILES = [
    { key: "gold", cls: "gold", row: "freshness", label: "Secured (100%)", note: "secured units at 100%" },
    { key: "fresh", cls: "fresh", row: "freshness", label: "Fresh (90%)", note: "secured units at 90%" },
    { key: "fading", cls: "fading", row: "freshness", label: "Fading (80%)", note: "secured units at 80%" },
    { key: "soon", cls: "soon", row: "freshness", label: "Revisit soon (under 80%)", note: "secured units under 80%" },
    { key: "lv-red", cls: "lv-red", row: "level", label: "Levels 1 to 3: still learning", note: "units at level 1 to 3, not secured" },
    { key: "lv-amber", cls: "lv-amber", row: "level", label: "Levels 4 to 6: still learning", note: "units at level 4 to 6, not secured" },
    { key: "lv-green", cls: "lv-green", row: "level", label: "Levels 7 to 9: still learning", note: "units at level 7 to 9, not secured" },
    { key: "lv-top", cls: "lv-top", row: "level", label: "Level 10: not secured yet", note: "units at level 10, not secured" },
    { key: "none", cls: "none", row: "level", label: Secured.PLACEMENT_TO_DO, note: "units started, quick check not finished" }, // review finding N2: one phrase
  ];
  const SUMMARY_ROWS = [{ id: "freshness", label: "Freshness" }, { id: "level", label: "Level" }];

  // ---------- The Students page's third row of tiles: Exam Mode ----------
  // One unit is one student's one Exam Mode pack, counted in the band of its LATEST score: the newest finished full
  // (rung 5) question of that pack, mixed sets included. A paste-flagged answer isn't a score (exam.js completionsOf).
  // A pack with no finished full question isn't counted. Not the first or best score.
  // PLACEHOLDER cut-offs (percentages): change them here and nowhere else (the tiles and the colour key read these).
  const EXAM_CUTS = { g4: 40, g56: 50, g78: 70, g9: 90 };
  const examRange = (lo, hi) => lo + "\u2013" + (hi - 1) + "%";
  const EXAM_BANDS = [
    { key: "below", cls: "lv-red", min: 0, label: "Below grade 4", range: "under " + EXAM_CUTS.g4 + "%" },
    { key: "g4", cls: "lv-amber", min: EXAM_CUTS.g4, label: "Grade 4", range: examRange(EXAM_CUTS.g4, EXAM_CUTS.g56) },
    { key: "g56", cls: "lv-green", min: EXAM_CUTS.g56, label: "Grades 5\u20136", range: examRange(EXAM_CUTS.g56, EXAM_CUTS.g78) },
    { key: "g78", cls: "lv-top", min: EXAM_CUTS.g78, label: "Grades 7\u20138", range: examRange(EXAM_CUTS.g78, EXAM_CUTS.g9) },
    { key: "g9", cls: "grade9", min: EXAM_CUTS.g9, label: "Grade 9", range: EXAM_CUTS.g9 + "%+" },
  ];
  // pct is compared as it is (39.5% is still below grade 4).
  const examBandOf = (pct) => EXAM_BANDS.reduce((found, b) => (pct >= b.min ? b : found), EXAM_BANDS[0]);
  // The latest score of one pack from one student's records, as a percentage, or null. Exam: exam.js.
  function examLatestPct(pack, recs, Exam) {
    const done = Exam.completionsOf(Exam.fullQuestionsOf(pack), recs, { mixed: true }).filter((c) => c.max > 0);
    if (!done.length) return null;
    const last = done.reduce((a, b) => (b.t >= a.t ? b : a));
    return (100 * last.total) / last.max;
  }
  // students: examStudents(data); packs: the live packs. -> { below: [{ student, packId, pct }], g4: [...], ... }: each
  // band's student-packs, lowest score first (then by name, then by pack). The tiles' counts and the Exam Mode page's band
  // list both come from this, so a band's count is always the number of rows in its list.
  function examBandRows(students, packs, Exam) {
    const out = Object.fromEntries(EXAM_BANDS.map((b) => [b.key, []]));
    for (const s of students) for (const p of packs) {
      const pct = examLatestPct(p, s.recs, Exam);
      if (pct != null) out[examBandOf(pct).key].push({ student: s.nickname, packId: p.id, pct });
    }
    for (const k of Object.keys(out)) out[k].sort((a, b) => a.pct - b.pct || a.student.localeCompare(b.student) || (a.packId < b.packId ? -1 : a.packId > b.packId ? 1 : 0));
    return out;
  }
  // -> { below, g4, g56, g78, g9 }: how many student-packs.
  function examTileCounts(students, packs, Exam) {
    const rows = examBandRows(students, packs, Exam);
    return Object.fromEntries(EXAM_BANDS.map((b) => [b.key, rows[b.key].length]));
  }
  // The Exam Mode page's "How the class is doing": one line per band; selecting a line opens that band's students and exam
  // sets (each with the latest score on the set, lowest first). Only one band is open at a time (openKey). packName(id)
  // gives the exam set's name. rows: examBandRows' reply, or null while the questions load.
  function examBandListHtml(rows, packName, openKey) {
    if (!rows) return '<p class="small">Loading…</p>';
    const esc2 = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    return '<ul class="ex-bands">' + EXAM_BANDS.map((b) => {
      const list = rows[b.key], open = b.key === openKey;
      return '<li class="ex-band-line' + (open ? " open" : "") + '"><button type="button" class="ex-band-btn" data-ex-band="' + b.key + '" aria-expanded="' + open + '" aria-controls="ex-band-' + b.key + '">' +
        '<span class="rag rag-' + b.cls + '">' + b.label + '</span> <span class="ex-band-range">' + b.range + '</span> <strong class="ex-band-count">' + list.length + '</strong> <span class="small">' + (list.length === 1 ? "latest score" : "latest scores") + "</span></button>" +
        (!open ? "" : '<div id="ex-band-' + b.key + '" class="ex-band-rows">' + (!list.length ? '<p class="small">No one is in this band yet.</p>'
          : '<table class="ex-table"><thead><tr><th scope="col">Student</th><th scope="col">Exam set</th><th scope="col" class="num">Latest score</th></tr></thead><tbody>' +
            list.map((r) => "<tr><th scope=\"row\">" + esc2(r.student) + "</th><td data-label=\"Exam set\">" + esc2(packName(r.packId)) + '</td><td class="num" data-label="Latest score">' + Math.round(r.pct) + "%</td></tr>").join("") +
            "</tbody></table>") + "</div>") + "</li>";
    }).join("") + "</ul>";
  }
  const examKeyHtml = () => "Exam Mode, each exam set's latest score: " + EXAM_BANDS.map((b) => '<span class="rag rag-' + b.cls + '">' + b.label + " (" + b.range + ")</span>").join(" ") + ".";
  // The row itself, in the other tile rows' markup. counts: examTileCounts', or null while the questions load.
  function examTilesHtml(counts) {
    return '<div class="rag-row" role="group" aria-labelledby="st-row-exam"><p class="rag-row-label" id="st-row-exam">Exam Mode</p>' + (!counts ? '<p class="small">Loading\u2026</p></div>'
      : '<div class="rag-tiles rag-tiles-5">' + EXAM_BANDS.map((b) => '<div class="rag-tile rag-tile-' + b.cls + '" title="' + b.label + ": latest score " + b.range + '"><span class="rag rag-' + b.cls + '">' + b.label + "</span><strong>" +
        unitCountText(counts[b.key]) + '</strong><span class="small">latest scores ' + b.range + "</span></div>").join("") + "</div></div>");
  }

  // The one rule for what a cell is, used by both the tiles' counts and the table's chips (overviewCell), so the two
  // can't drift apart: the tile key (also the chip's colour class) of scoreTable's cell, or null for a unit not started.
  // A secured score is at least 50%, so anything under 80% is Revisit soon.
  const cellTileOf = (c) => (!c || !c.started ? null : !c.placed ? "none" : c.secured ? c.band.cls : c.levelBand.cls);
  const unitCountText = (n) => n + (n === 1 ? " unit" : " units");

  // One row per student, one cell per unit in unitIds. A cell has unitCell's fields (tooEasy and tooHard: the student
  // pressed that button in the unit), plus tooEasyAt and tooHardAt (the newest press), placed, and:
  //   - a secured unit: score (its secured score) and band (its freshness band);
  //   - a placed unit that isn't secured yet: score null and levelBand (the level's colour), never 0%;
  //   - not started, or placement to do (grey): score, band and levelBand null.
  // A student's average (studentAverage, below) counts only averageUnitIds: the units of the class's stage. The table
  // can show more units than that (the Students page shows every unit): those still have their cells, but they never
  // change an average or the RAG. The tiles count every cell the table shows, in or out of the stage (cellTileOf). averageUnitIds left out: every unit in unitIds counts.
  // The class average per unit is of the students who have secured it; a unit outside averageUnitIds has none
  // (counted false).
  function scoreTable(data, unitIds, now, averageUnitIds) {
    const avgUnits = averageUnitIds || unitIds;
    const by = attemptsByStudentUnit(data);
    const pressed = lastButtonPresses(data);
    const rows = Object.entries(data.students).map(([id, s]) => {
      const units = (data.progress[id] || { units: {} }).units || {};
      const mine = by[id] || {};
      const cells = {};
      for (const u of unitIds) {
        const base = unitCell(units[u]);
        const sec = Secured.score(mine[u] || [], u, now);
        const isPlaced = placed(base);
        const secured = isPlaced && sec.secured;
        const score = secured ? sec.score : null;
        const lb = isPlaced && !secured ? levelBand(base.level) : null;
        cells[u] = Object.assign(base, {
          placed: isPlaced, secured, score, band: secured ? Secured.band(score) : null, levelBand: lb, rag: secured ? ragOf(score) : lb ? lb.rag : null,
          levelTenPasses: sec.passes, floor: sec.floor,
          tooEasyAt: base.tooEasy ? pressed[id + "|" + u + "|too-easy"] || null : null,
          tooHardAt: base.tooHard ? pressed[id + "|" + u + "|too-hard"] || null : null,
        });
      }
      const times = data.attempts.filter((a) => a.studentId === id).map((a) => a.at).sort();
      return Object.assign({ studentId: id, name: s.name, cells }, studentAverage(cells, avgUnits), { lastActive: times[times.length - 1] || null });
    });
    // green, amber, red and notPlaced: the RAG counts of students (as the class scores export's RAG column). tiles: the
    // summary tiles' counts of student-units (SUMMARY_TILES), one for every cell of every row that cellTileOf places.
    const summary = { green: 0, amber: 0, red: 0, notPlaced: 0, tiles: Object.fromEntries(SUMMARY_TILES.map((t) => [t.key, 0])) };
    for (const r of rows) {
      summary[r.rag || "notPlaced"] += 1;
      for (const u of unitIds) { const key = cellTileOf(r.cells[u]); if (key) summary.tiles[key] += 1; }
    }
    const unitAverages = unitIds.map((u) => {
      const counted = avgUnits.includes(u);
      const xs = counted ? rows.map((r) => r.cells[u].score).filter((x) => x != null) : [];
      const average = xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
      return { unit: u, counted, average, band: average == null ? null : Secured.band(average), students: xs.length };
    });
    return { rows, summary, unitAverages };
  }

  // The one rule for a student's average, used everywhere an average is shown (scoreTable: the Students table's
  // Average column, the teacher's student page and the Class scores export). cells: scoreTable's cells;
  // unitIds: the units that count, the class's stage's (Curriculum.stageUnits). The average of their secured units;
  // with none secured, their average level over their placed units instead (averageLevel, in the level's colour); with
  // no placed unit, neither. startedAny: whether any of those units is started, so a student with no placed unit reads
  // "Not started" (nothing started yet) or "Placement to do" (started, no quick check finished).
  // -> { average, band, averageLevel, levelBand, rag, startedAny }
  function studentAverage(cells, unitIds) {
    const own = unitIds.filter((u) => cells[u]);
    const scored = own.map((u) => cells[u].score).filter((x) => x != null);
    const average = scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null;
    const levels = own.filter((u) => cells[u].placed).map((u) => cells[u].level).filter((x) => typeof x === "number");
    const averageLevel = average == null && levels.length ? Math.round(levels.reduce((a, b) => a + b, 0) / levels.length) : null;
    const levelColour = averageLevel == null ? null : levelBand(averageLevel);
    return { average, band: average == null ? null : Secured.band(average), averageLevel, levelBand: levelColour,
      rag: average != null ? ragOf(average) : levelColour ? levelColour.rag : null, startedAny: own.some((u) => cells[u].started) };
  }

  // key: "name", "average" or a unit id: not started or placement to do first, then not secured yet by level, then
  // secured by score (a secured score is at least 50, so 10 + score is always above a level).
  function sortScoreTable(rows, key, dir) {
    const cellVal = (c) => (!c ? -1 : c.score != null ? 10 + c.score : c.levelBand ? c.level : -1);
    const val = (r) => (key === "name" ? r.name.toLowerCase() : key === "average" ? (r.average != null ? 10 + r.average : r.averageLevel != null ? r.averageLevel : -1) : cellVal(r.cells[key]));
    return rows.slice().sort((a, b) => {
      const x = val(a), y = val(b);
      if (x < y) return -dir;
      if (x > y) return dir;
      return a.name.localeCompare(b.name);
    });
  }

  // One student's page: their row of scoreTable, and their newest attempts (Check presses, skips and "Show me how").
  // averageUnitIds: the units their average counts (the class's stage's), as scoreTable.
  function studentDetail(data, studentId, unitIds, now, max, averageUnitIds) {
    const row = scoreTable({ students: { [studentId]: data.students[studentId] || { name: "(removed)" } }, progress: data.progress,
      attempts: data.attempts.filter((a) => a.studentId === studentId), buttonLog: (data.buttonLog || []).filter((b) => b.studentId === studentId) }, unitIds, now, averageUnitIds).rows[0];
    const recent = data.attempts.filter((a) => a.studentId === studentId).sort(byTimeDesc).slice(0, max || 30).map((a) => ({
      at: a.at, unit: a.unit, taskId: a.taskId, phase: a.phase || "", level: a.taskLevel,
      result: a.kind === "skip" ? "skipped" : a.kind === "hint" ? "Show me how" : a.result, hints: a.hints || 0,
      failedTest: a.failedTest == null ? null : a.failedTest, category: a.category || "", misconceptions: a.misconceptions || [],
    }));
    return Object.assign(row, { recent, failsInARow: Object.fromEntries(unitIds.map((u) => [u, row.cells[u].failsInARow || 0])) });
  }

  // ---------- The Students page table (HTML text; teacher.js puts it on the page) ----------
  // Two rows per student: Freshness (a secured unit's score and band, Secured.BANDS) and Level (the current level, in
  // its colour while the unit isn't secured yet, Secured.levelBand). The text and colours are the ones the single cell
  // showed before, split between the two rows; the rules are unchanged. The unit columns come in groups (the
  // curriculum's unit groups, with A-level split into its two subsections), one table per group with every unit of
  // the group. A table wider than its block scrolls sideways inside its own wrapper (styles.css .overview-wrap), with
  // the Name and Shows columns fixed on the left; the page itself never scrolls sideways.
  const htmlEsc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  // A unit whose quick check isn't finished: "Placement to do" in both rows (review finding N2), grey in the Freshness
  // row (and the Average column, for a student with no unit placed), blue in the Level row as the student's unit card.
  const PLACEMENT_GREY_HTML = '<span class="rag rag-none">' + Secured.PLACEMENT_TO_DO + "</span>";
  const PLACEMENT_TO_DO_HTML = '<span class="rag rag-placement">' + Secured.PLACEMENT_TO_DO + "</span>"; // as the student's unit card
  const NOT_STARTED_HTML = '<span class="small">Not started</span>';

  // [{ id, title, units, block }]: unitIds in the curriculum's groups, in order (the order of UNITS); units in no
  // group last. One entry per group with all its units; a group with none of unitIds is left out. block: the heading
  // of the collapsible block the table is in (a subsection's is "A-level: Programming techniques").
  function overviewGroups(unitIds, unitGroups) {
    const out = [];
    const add = (id, title, units, block) => { if (units.length) out.push({ id, title, units, block }); };
    for (const g of unitGroups || []) for (const part of g.subsections || [g]) add(part.id, part.title, part.units.filter((u) => unitIds.includes(u)), part === g ? g.title : g.title + ": " + part.title);
    const listed = out.reduce((all, g) => all.concat(g.units), []);
    add("other", "Other units", unitIds.filter((u) => !listed.includes(u)), "Other units");
    return out;
  }

  // One unit's two cells, { fresh, level }, from scoreTable's cell. flagsHtml(c): the Too easy / Way too hard flags.
  // pasteHtml: the unit's large paste flag button (pasteFlagHtml), in the Level cell only; the Freshness cell and the
  // sort order never change because of it.
  function overviewCell(c, flagsHtml, pasteHtml) {
    const paste = pasteHtml ? " " + pasteHtml : "";
    const tile = cellTileOf(c); // the same rule the summary tiles count by
    if (!tile) return { fresh: NOT_STARTED_HTML, level: NOT_STARTED_HTML + paste };
    const placement = c.placementStatus === "done" ? "Placement: started at " + c.placementStart : "Placement: " + PLACEMENT_STATUS[c.placementStatus];
    const fresh = tile === "none" ? PLACEMENT_GREY_HTML
      : c.secured ? '<span class="rag rag-' + tile + '">' + c.score + "% · " + htmlEsc(c.band.label) + "</span>"
      : '<span class="small">Not secured yet</span>';
    const flags = flagsHtml && (c.tooEasy || c.tooHard) ? flagsHtml(c) : "";
    // While the quick check isn't finished: the student's own blue "Placement to do" chip, never a level.
    const level = (c.placementToDo ? PLACEMENT_TO_DO_HTML
      : c.placed && !c.secured ? '<span class="rag rag-' + tile + '">' + htmlEsc(c.levelBand.label) + "</span>" : '<span class="lvl">Level ' + c.level + "</span>") +
      paste + (c.complete ? ' <span class="badge-complete" title="Passed a level 10 task">★ Complete</span>' : "") +
      '<br><span class="small">' + htmlEsc(placement) + "</span>" + (flags ? "<br>" + flags : "");
    return { fresh, level };
  }

  // The student's Average column, { fresh, level }: the average of their secured units, or (none secured yet) their
  // average level in its colour.
  function overviewAverage(r) {
    if (r.band) return { fresh: '<span class="rag rag-' + r.band.cls + '">' + r.average + "% · " + htmlEsc(r.band.label) + "</span>", level: "" };
    if (r.levelBand) return { fresh: '<span class="small">No unit secured yet</span>', level: '<span class="rag rag-' + r.levelBand.cls + '">Average ' + htmlEsc(r.levelBand.label.toLowerCase()) + "</span>" };
    // No unit placed: "Placement to do" if they have started one, "Not started" if they haven't started any.
    return { fresh: r.startedAny ? PLACEMENT_GREY_HTML : NOT_STARTED_HTML, level: "" };
  }

  // The flag's one name on the teacher side (review finding N3): the Students page's flag, its key and dialog, and the
  // homework report all say it.
  const PASTE_FLAGGED = "Paste flagged";
  // Plain names for the failure categories, shown on screen (review finding N11). The exports keep the codes, which the
  // data dictionary explains.
  const FAILURE_NAMES = { WRONG_OUTPUT: "Wrong output", SYNTAX: "Syntax error", NAME: "Name error", TYPE: "Type error", TIMEOUT: "Took too long",
    NO_ANSWER: "No answer", ORDER: "Lines in the wrong order", OTHER_ERROR: "Other error", WRONG_CHOICE: "Wrong choice", WRONG_ERROR_KIND: "Wrong kind of error" };
  const failureName = (code) => (code && FAILURE_NAMES[code]) || code || "";
  // A unit's paste flag button for the Level cell: a small red flag, "Paste flagged" (with the count when
  // there are several, "3 flags"), which opens the details (teacher.js). "" when the unit has no flag.
  const PASTE_ICON = '<svg class="paste-flag-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3 1v14h1.6V9.4h3.2l.6 1.4H14V2.6H9.2L8.6 1.2H4.6V1z" fill="currentColor"/></svg>';
  function pasteFlagHtml(studentId, unit, flags) {
    const n = (flags || []).length;
    if (!n) return "";
    const label = PASTE_FLAGGED + (n > 1 ? ", " + PasteDetails.countText(n) : "") + ". Open the details";
    return '<button type="button" class="paste-flag-btn" data-paste-student="' + htmlEsc(studentId) + '" data-paste-unit="' + htmlEsc(unit) + '" aria-label="' + htmlEsc(label) + '" title="' + htmlEsc(label) + '">' +
      PASTE_ICON + (n > 1 ? '<span class="paste-flag-count">' + htmlEsc(PasteDetails.countText(n)) + "</span>" : "") + "</button>";
  }

  // o = { rows (scoreTable rows, sorted and filtered), unitIds, unitGroups (Curriculum.UNIT_GROUPS), unitTitle, sortKey,
  // sortDir, when (a time as the page shows it), flagsHtml, pasteHtml (studentId, unit) -> the paste flag button, buttonHtml, collapsed }.
  // Every table has the same first three columns (Name, Shows, Average), then one column per unit of its group.
  // buttonHtml (Collapse.buttonHtml) and collapsed (the collapsed ids, Collapse.collapsedIds): each group's table is
  // in a collapsible block, open unless its id ("ov-" and the group's id) is collapsed; its button says Hide or Show.
  function overviewTablesHtml(o) {
    if (!o.rows.length) return '<p class="small">No students to show yet.</p>';
    const groups = overviewGroups(o.unitIds, o.unitGroups);
    const tables = overviewTables(o, groups);
    if (!o.buttonHtml) return tables.join("");
    return groups.map((g, i) => {
      const id = "ov-" + g.id, bodyId = "ov-body-" + g.id;
      const open = !(o.collapsed || []).includes(id);
      const count = '<span class="group-count">' + g.units.length + " unit" + (g.units.length === 1 ? "" : "s") + "</span>";
      return '<section class="overview-block" aria-labelledby="' + id + '-h"><h4 class="group-heading" id="' + id + '-h">' + o.buttonHtml(id, bodyId, htmlEsc(g.block), open, count, false, true) + "</h4>" +
        '<div class="group-body" id="' + bodyId + '"' + (open ? "" : " hidden") + ">" + tables[i] + "</div></section>";
    }).join("");
  }

  // One table's HTML for each of groups (overviewGroups). The wrapper scrolls sideways (a keyboard can scroll it too:
  // it can take focus, and it is named for screen readers). ov-name and ov-shows cells stay fixed on the left.
  function overviewTables(o, groups) {
    const sorted = (key) => (key === o.sortKey ? ' aria-sort="' + (o.sortDir === 1 ? "ascending" : "descending") + '"' : "");
    // extra: HTML under the heading's button (a unit's specification code, prompt 28: o.specLabelHtml).
    const head = (key, label, cls, extra) => '<th scope="col"' + (cls ? ' class="' + cls + '"' : "") + sorted(key) + '><button type="button" data-sort="' + htmlEsc(key) + '">' + htmlEsc(label) + "</button>" + (extra || "") + "</th>";
    const td = (html, label) => '<td class="unit-cell" data-label="' + htmlEsc(label) + '">' + html + "</td>";
    return groups.map((g) => {
      const titles = g.units.map((u) => o.unitTitle(u));
      const body = o.rows.map((r) => {
        const avg = overviewAverage(r);
        const cells = g.units.map((u) => overviewCell(r.cells[u], o.flagsHtml, o.pasteHtml ? o.pasteHtml(r.studentId, u) : ""));
        return '<tbody class="ov-student">' +
          '<tr class="ov-fresh"><th scope="rowgroup" rowspan="2" class="ov-name"><a href="#student=' + encodeURIComponent(r.studentId) + '">' + htmlEsc(r.name) + "</a>" +
            '<br><span class="small">Last active ' + htmlEsc(o.when(r.lastActive)) + "</span></th>" +
            '<th scope="row" class="ov-shows">Freshness</th>' + td(avg.fresh, "Average") + cells.map((c, i) => td(c.fresh, titles[i])).join("") + "</tr>" +
          '<tr class="ov-level"><th scope="row" class="ov-shows">Level</th>' + td(avg.level, "Average") + cells.map((c, i) => td(c.level, titles[i])).join("") + "</tr>" +
          "</tbody>";
      }).join("");
      return '<div class="table-wrap overview-wrap" role="region" tabindex="0" aria-label="' + htmlEsc(g.block + ", " + g.units.length + (g.units.length === 1 ? " unit" : " units") + ". Scroll sideways to see them all") + '">' +
        '<table class="overview-table" data-group="' + htmlEsc(g.id) + '" style="--ov-units: ' + g.units.length + '">' +
        '<caption>' + htmlEsc(g.title) + "</caption>" +
        '<colgroup><col class="ov-col-name"><col class="ov-col-shows"><col class="ov-col-avg">' + g.units.map(() => '<col class="ov-col-unit">').join("") + "</colgroup>" +
        "<thead><tr>" + head("name", "Name", "ov-name") + '<th scope="col" class="ov-shows">Row</th>' + head("average", "Average") + g.units.map((u, i) => head(u, titles[i], null, o.specLabelHtml ? o.specLabelHtml(u) : "")).join("") + "</tr></thead>" +
        body + "</table></div>";
    });
  }

  // The class scores export: per student, the average and each unit's secured score, its label and the level.
  function classScoresCsv(table, unitIds, unitTitle) {
    const cols = [{ key: "name", label: "Name" }, { key: "average", label: "Average secured score" }, { key: "rag", label: "RAG" }];
    for (const u of unitIds) {
      const t = unitTitle ? unitTitle(u) : u;
      cols.push({ key: u + "_score", label: t + ": secured score" }, { key: u + "_label", label: t + ": label" }, { key: u + "_level", label: t + ": level" });
    }
    const rows = table.rows.map((r) => {
      // "Placement to do" where the screen shows it (review finding N2), so the file reads the same as the page.
      const TO_DO = Secured.PLACEMENT_TO_DO;
      const out = { name: r.name, average: r.average != null ? r.average : r.averageLevel != null ? "not secured yet" : r.startedAny ? TO_DO : "not started", rag: r.rag || "" };
      for (const u of unitIds) {
        const c = r.cells[u];
        out[u + "_score"] = !c.started ? "not started" : !c.placed ? TO_DO : c.secured ? c.score : "not secured yet";
        out[u + "_label"] = !c.started ? "" : !c.placed ? TO_DO : c.secured ? c.band.label : c.levelBand.label + " (not secured yet)";
        out[u + "_level"] = levelShown(c); // "Placement to do" while the quick check isn't finished, as on the screen
      }
      return out;
    });
    return toCsv(cols, rows);
  }

  // ---------- CSV ----------
  function csvCell(v) {
    const s = String(v == null ? "" : v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  // columns = [{ key, label? }]; rows = objects. The header uses label (or key).
  function toCsv(columns, rows) {
    return [columns.map((c) => csvCell(c.label || c.key)).join(",")]
      .concat(rows.map((r) => columns.map((c) => csvCell(r[c.key])).join(","))).join("\r\n");
  }
  const json = (v) => (v == null ? "" : JSON.stringify(v));

  // Every column of the full export, with a plain-English explanation (written to data-dictionary.csv).
  const FULL_COLUMNS = [
    ["record_type", "What this row records. One of: attempt, skip, hint, level_change, button_use, placement_result, placement_reset (see the record_type rows below)."],
    ["record_id", "A unique id for this row. Attempt ids start with a-, button uses with b-, placement records with p-. Level changes have no stored id, so one is made from the row number (l-1, l-2, …)."],
    ["timestamp", "When it happened, in UTC, in ISO 8601 format (for example 2026-10-28T09:15:02.123Z)."],
    ["student_id", "A stable id for the student, created when they first typed their name in this browser. Two students with the same name have different ids."],
    ["student_name", "The name the student typed. Not a login; it may not be unique."],
    ["unit", "The unit: output (Output and sequence), variables (Variables and input), data-types (Data types and casting), maths (Maths in Python), selection (Selection), loops-condition (Condition-controlled loops), loops-count (Count-controlled loops), strings (Strings), random (Random), lists (Lists), functions-basic (Functions, no return value), functions-return (Functions, return values), file-handling (File handling), arrays-2d (2D arrays), validation (Validation), validation-presence (Presence checks), validation-type (Type checks), validation-range (Range checks), validation-format (Format checks), validation-length (Length checks), authentication (Authentication), debugging-gcse (Debugging (GCSE)), trace-tables (Trace tables), linear-search (Linear search), binary-search (Binary search), bubble-sort (Bubble sort), insertion-sort (Insertion sort), merge-sort (Merge sort), recursion (Recursion), scope-parameters (Scope and parameters), oop-classes (Object-oriented programming: classes and objects), oop-methods (Object-oriented programming: methods), oop-encapsulation (Object-oriented programming: encapsulation), oop-inheritance (Object-oriented programming: inheritance and polymorphism), debugging (Debugging), records-tuples (Records and tuples), stacks-queues (Stacks and queues), linked-lists (Linked lists), hash-tables (Hash tables) or arrays-3d (3D arrays)."],
    ["task_id", "The task. Bank tasks come from tasks.json (for example if-L3a). Placement tasks have P in the id (for example sel-P5a). Tasks made from a template have an id of the form <template id>#<seed>. An older export may name a task by an old id that tasks.json now lists in that task's former_ids."],
    ["template_id", "For a task made from a template (a variant with different values, in practice once the bank tasks at a level are passed, in Endless mode, and write-from-scratch tasks), the template it came from. Empty for bank tasks."],
    ["phase", "Where it happened: placement (the starting test taken the first time a unit is opened), practice (normal practice in one unit), endless (Endless mode) or assignment (a class assignment set by the teacher, which is practice only: see assignment_id)."],
    ["task_type", "predict (choose the output), fill (fill in the blanks), parsons (put lines in order), partial-parsons (pick the missing line from a few options), trace (fill in a trace table), write (write code) or scratch (write from a blank editor)."],
    ["task_level", "The difficulty level of the task, 1 to 10. Levels 1-2 predict, 3-4 fill in, 5-6 Parsons, 7 complete a line, 8-10 write code. Some units set their own types: File handling, Validation and Authentication change a few levels, Trace tables is trace tables at every level, and the five searching and sorting units mix two types at some levels (see the README)."],
    ["student_level_before", "The student's level in this unit before this event. For attempts: before the task was finished. For level changes and button uses: the old level."],
    ["student_level_after", "The student's level in this unit after this event. Different from student_level_before only when the level changed."],
    ["attempt_number", "For attempts: which Check press on this task this was (1 = first). Write, fill, Parsons, pick-the-missing-line and trace tasks can be checked many times; predict tasks once (twice in placement)."],
    ["result", "For attempts: pass (every test passed / right option chosen) or fail. For skips: skipped (the student gave up on the task, which counts as not passed)."],
    ["failure_category", "For failed attempts only: why it failed, worked out automatically (the student never chooses). One of the failure_category values listed below."],
    ["failure_details", "For failed attempts: extra facts about the failure as JSON, for example the line number of a syntax error, the misspelled name, the types mixed, or which test failed."],
    ["misconception_matches", "For failed attempts: ids of the misconceptions whose buggy example program gave exactly the same result as the student on the failing test, separated by semicolons. Empty means no match was found (not that there was no misconception)."],
    ["hints_used", "How many hints the student had opened on this task at the time of the row (0 to 3)."],
    ["failed_test_number", "For failed attempts: which test (1 = first) was used as evidence – the first one that failed. For trace tasks: the first row of the trace table that is wrong (1 = the top row). Empty when the code wasn't run (for example an empty answer)."],
    ["failed_test_inputs", "For failed attempts: the inputs given to the program in that test, as a JSON list of strings, in the order input() received them."],
    ["expected_output", "For failed attempts: what the program should have printed for that test (for predict tasks, the correct option; for trace tasks, that row of the real trace table, as column=value pairs for the cells that change)."],
    ["student_output", "For failed attempts: what the student's program actually printed for that test (for predict tasks, the option they chose; for trace tasks, their version of that row, in the same form as expected_output). Trailing spaces are ignored when outputs are compared. Cut to 2000 characters."],
    ["student_error_type", "For failed attempts: the Python error the program stopped with on that test (for example TypeError), or empty if it ran to the end. Timeout means it ran too long and was stopped."],
    ["student_error_kind", "For failed attempts: a short label for how the run ended, used for misconception matching. Empty if no error; otherwise the error type, with more detail for some errors (see the student_error_kind values below)."],
    ["student_code", "For failed attempts: the code that was checked. For fill tasks the blanks are filled in; for Parsons tasks it is the lines in the student's order with their indentation; for pick-the-missing-line tasks it is the program with the chosen line; for trace tasks it is their whole table (columns separated by |, - for an empty cell). Empty for predict tasks. Cut to 2000 characters."],
    ["button", "For button uses: too-easy (the student pressed 'This is too easy') or too-hard ('This is way too hard'). Each can be used once per unit."],
    ["level_change_reason", "For level changes: why the level changed. One of the level_change_reason values listed below."],
    ["placement_start_level", "For placement results: the level the student started practice at (the level of the highest placement task passed, or 1 if none was passed)."],
    ["placement_results", "For placement results: each placement task as JSON – its level, task id, whether it was passed, the number of attempts and the hints used."],
    ["hint_type", "For hint rows: which kind of help was used. show-me-how means the student pressed 'Show me how' and saw a worked example (see the hint_type values below). Ordinary hints are not separate rows: they are counted in hints_used. On an attempt row, show-me-how means the student had used 'Show me how' on that task first, so a pass doesn't count towards the secured score (empty on attempts recorded before this was added); section-presence, section-type, section-range, section-format or section-length means the attempt was made in that section's practice of the Validation unit (see the hint_type values below)."],
    ["variant_fingerprint", "For tasks made from a template: the template id and the values drawn for this variant. Two rows with the same fingerprint are the same task. A passed fingerprint is never given to that student again in that unit. Empty for bank tasks (their task_id is their fingerprint)."],
    ["assignment_id", "For rows with phase assignment: the id of the class assignment the task was set in (backend mode only). Assignment work is practice only: it never changes the student's level, streaks, passed tasks or progress, tries are unlimited, hints are free and 'Show me how' is always offered, so student_level_before and student_level_after are the same (empty if the student hadn't started the unit). Empty for every other row, and for an assignment the teacher has since deleted."],
  ];

  const VALUE_NOTES = [
    ["record_type", "attempt", "One press of Check (or choosing a predict option). Passes and fails are both recorded."],
    ["record_type", "skip", "The student skipped a task. In practice this counts as a fail for the adaptive rule."],
    ["record_type", "hint", "The student asked for extra help on a task. hint_type says which kind. result is the hint type too."],
    ["hint_type", "show-me-how", "'Show me how': a worked example on a similar problem, then the key step for this task. Offered after 2 failed attempts on the same task. The task can then not be a strong pass (it can't count towards moving up), but it doesn't count towards the 3-hints move down, and it doesn't change the level or the pass and fail streaks by itself."],
    ["hint_type", "section-presence, section-type, section-range, section-format, section-length", "On an attempt row: the attempt was made in that section's practice of the Validation unit (the student chose one kind of check to practise at their level). It is practice (phase practice) and counts on the student's progress, but it never changes their level, and a pass doesn't count towards the secured score."],
    ["record_type", "level_change", "The student's level in a unit changed. The reason is in level_change_reason."],
    ["record_type", "button_use", "The student pressed 'This is too easy' or 'This is way too hard'."],
    ["record_type", "placement_result", "The student finished the placement test in a unit."],
    ["record_type", "placement_reset", "A teacher reset the placement test for this student and unit, so they take it once more."],
    ["phase", "placement", "The starting test (4 tasks at levels 2, 5, 7 and 9, up to 2 attempts each). It does not count towards moving up or down."],
    ["phase", "practice", "Normal practice in one unit."],
    ["phase", "endless", "Endless mode, open once a unit is completed."],
    ["phase", "assignment", "A class assignment set by the teacher (assignment_id says which). Practice only: no effect on the level or progress, unlimited tries, free hints."],
    ["failure_category", "SYNTAX", "The code couldn't be understood by Python (a syntax or indentation error). failure_details gives the line."],
    ["failure_category", "NAME", "A variable or function name was used before it was defined (often a spelling mistake). failure_details gives the name."],
    ["failure_category", "TYPE", "An operation on values that don't go together, such as adding text and a number. failure_details gives the types."],
    ["failure_category", "TIMEOUT", "The code ran too long or printed far too much and was stopped. Usually a loop that never ends."],
    ["failure_category", "NO_ANSWER", "Nothing was given: an empty editor, no blanks filled, no Parsons lines, or code that is only comments or pass."],
    ["failure_category", "ORDER", "Parsons tasks: exactly the right lines were used, but in the wrong order or with the wrong indentation."],
    ["failure_category", "OTHER_ERROR", "The code stopped with another error, for example ValueError (int() of something that isn't a whole number), ZeroDivisionError, or asking for more input than the test gives."],
    ["failure_category", "WRONG_OUTPUT", "The code ran, but what it printed didn't match the expected output for the test in failed_test_number."],
    ["failure_category", "WRONG_CHOICE", "Predict tasks: the option chosen is not what the program prints."],
    ["failure_category", "WRONG_ERROR_KIND", "Debugging (GCSE) tasks: the answer to part 1 (is the error a syntax error or a logic error?) was wrong, so the program wasn't run. failure_details lists which part was wrong and what was chosen."],
    ["student_error_kind", "SyntaxError:assign-in-condition", "A syntax error caused by a single = in an if, elif or while condition."],
    ["student_error_kind", "TypeError:concat", "A TypeError from joining text and a number with +."],
    ["student_error_kind", "TypeError:compare", "A TypeError from comparing text with a number (for example with < or >=)."],
    ["student_error_kind", "TypeError:operand", "A TypeError from doing maths (- * / // % **) with text."],
    ["student_error_kind", "Timeout", "The program ran too long or printed too much and was stopped."],
    ["student_error_kind", "NoMoreInput", "The program asked for more input than the test gives."],
    ["level_change_reason", "passes", "Moved up 1: 2 strong passes in a row (a strong pass uses 1 hint or fewer)."],
    ["level_change_reason", "fast", "Moved up 2: 5 strong passes in a row covering 3 or more different skills."],
    ["level_change_reason", "fails", "Moved down 1: 2 fails in a row."],
    ["level_change_reason", "hints", "Moved down 1: used 3 hints on one task."],
    ["level_change_reason", "recovery", "Moved down 1: 2 fails soon after moving up. The level is then capped for 5 tasks."],
    ["level_change_reason", "placement", "Set by the placement test."],
    ["level_change_reason", "too-easy", "The student pressed 'This is too easy': up 1."],
    ["level_change_reason", "too-hard", "The student pressed 'This is way too hard': down 1 (never below 1)."],
    ["level_change_reason", "completed", "Completed Level 10 (2 strong passes in a row there). The level stays 10; Endless mode unlocks."],
    ["level_change_reason", "reset", "The student reset their own progress in the unit, back to their starting level."],
    ["level_change_reason", "test-mode", "Set by a teacher using test mode (?test=1)."],
    ["level_change_reason", "test-mode-completed", "Marked as completed by a teacher in test mode."],
  ];

  function fullExportRows(data) {
    const rows = [];
    const base = (rec, type, id) => ({ record_type: type, record_id: id, timestamp: rec.at, student_id: rec.studentId, student_name: nameOf(data, rec.studentId), unit: rec.unit });
    for (const a of data.attempts) {
      const type = a.kind === "skip" ? "skip" : a.kind === "hint" ? "hint" : "attempt";
      rows.push(Object.assign(base(a, type, a.id), {
        task_id: a.taskId, template_id: a.templateId || "", phase: a.phase || "", task_type: a.taskType || "", task_level: a.taskLevel,
        student_level_before: a.levelBefore, student_level_after: a.levelAfter, attempt_number: a.attemptNumber,
        result: type === "skip" ? "skipped" : type === "hint" ? a.hintType || "hint" : a.result, failure_category: a.category || "", failure_details: a.category ? json(a.details) : "",
        hint_type: type === "skip" ? "" : a.hintType || "", variant_fingerprint: a.fingerprint || "",
        misconception_matches: (a.misconceptions || []).join(";"), hints_used: a.hints,
        failed_test_number: a.failedTest == null ? "" : a.failedTest, failed_test_inputs: a.inputs ? json(a.inputs) : "",
        expected_output: a.expected == null ? "" : a.expected, student_output: a.output == null ? "" : a.output,
        student_error_type: a.errorType || "", student_error_kind: a.errorKind || "", student_code: a.code || "",
        assignment_id: a.assignmentId || "",
      }));
    }
    data.levelLog.forEach((e, i) => rows.push(Object.assign(base(e, "level_change", "l-" + (i + 1)), {
      task_id: e.taskId || "", student_level_before: e.from == null ? "" : e.from, student_level_after: e.to, level_change_reason: e.reason,
    })));
    for (const b of data.buttonLog) {
      rows.push(Object.assign(base(b, "button_use", b.id), {
        task_id: b.taskId, phase: "practice", student_level_before: b.from, student_level_after: b.to, button: b.button,
      }));
    }
    for (const p of data.placementLog) {
      rows.push(Object.assign(base(p, p.kind === "reset" ? "placement_reset" : "placement_result", p.id), {
        phase: "placement",
        placement_start_level: p.kind === "reset" ? "" : p.startLevel,
        placement_results: p.kind === "reset" ? "" : json(p.results),
      }));
    }
    return rows.sort((a, b) => (a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0));
  }

  const fullExportCsv = (data) => toCsv(FULL_COLUMNS.map(([key]) => ({ key })), fullExportRows(data));

  function dataDictionaryCsv(misconceptions) {
    const rows = [{ kind: "about", name: "this file", meaning: "Explains the columns and values in the full data export (python-practice-full-data-*.csv). Each row of that file is one event from a Python practice app used by students aged 11–18. In local mode all data comes from one browser; in backend mode it is the whole class. Columns that don't apply to a row's record_type are empty." }];
    for (const [name, meaning] of FULL_COLUMNS) rows.push({ kind: "column", name, meaning });
    for (const [col, value, meaning] of VALUE_NOTES) rows.push({ kind: "value of " + col, name: value, meaning });
    for (const m of misconceptions || []) rows.push({ kind: "value in misconception_matches", name: m.id, meaning: m.name + ". " + m.description });
    return toCsv([{ key: "kind" }, { key: "name" }, { key: "meaning" }], rows);
  }

  // ---------- Points and leaderboards (secured.js studentPoints and boards) ----------
  // Each student's points now and 14 days ago, from the same records the server reads (supabase/functions/_shared/
  // points.ts): the saved level and placement of each unit, the attempts, and the level and placement logs.
  // units: [{ id, placement (the unit has a placement test) }]. -> { studentId: Secured.studentPoints result }
  function pointsByStudent(data, units, now) {
    const out = {};
    for (const id of Object.keys(data.students)) {
      const mine = (list) => (list || []).filter((e) => e.studentId === id);
      const attempts = mine(data.attempts);
      const levels = mine(data.levelLog);
      // A unit with no placement test is placed from the student's first record in it.
      const started = {};
      for (const e of attempts.concat(levels)) {
        if (units.some((u) => u.id === e.unit && !u.placement) && (!started[e.unit] || Date.parse(e.at) < Date.parse(started[e.unit]))) started[e.unit] = e.at;
      }
      out[id] = Secured.studentPoints({ units, current: ((data.progress || {})[id] || {}).units || {}, attempts,
        history: { levels, placements: mine(data.placementLog), started }, now });
    }
    return out;
  }
  // The rows Secured.boards ranks: [{ nickname, total, gain, unitCount, secured, level, programme, bonus }] (and extra
  // fields, such as className), as the server's (points-server.js classBoard): total is the combined total (secured +
  // level + programme points + re-secure bonus, prompt 23), gain the 14-day gain of secured + level, as before.
  function leaderboardStudents(data, units, now, extra) {
    const points = pointsByStudent(data, units, now);
    return Object.entries(data.students).map(([id, s]) => { const p = points[id];
      return Object.assign({ nickname: s.name, total: p.combined, gain: p.gain, unitCount: units.length, secured: p.secured, level: p.level, programme: p.programme, bonus: p.bonus }, extra || {}); });
  }

  // ---------- Certificates (local mode; certificates.js holds the rule, the server uses the same) ----------
  // Each student's certificates: what this browser's attempts earn now, added to those kept before (stored:
  // { studentId: [{ block_id, block_name, earned_on }] }, kept in this browser only). A kept one is never dropped,
  // and its first earned date stays. -> { studentId: [{ block_id, block_name, earned_on }] }, in the blocks' order.
  function certificatesFor(data, stored) {
    const out = {};
    for (const id of Object.keys(data.students)) {
      const mine = data.attempts.filter((a) => a.studentId === id);
      const earned = Certificates.earnedBlocks(mine, Certificates.startedFrom((data.progress || {})[id], mine));
      out[id] = Certificates.merge((stored || {})[id], earned);
    }
    return out;
  }
  // The Certificates page's rows: every student with at least one, by name, then the blocks' order.
  // -> [{ studentId, student_name, block_id, block_name, earned_on }]
  function certificateRows(data, certs) {
    const rows = [];
    for (const [id, s] of Object.entries(data.students).sort((a, b) => a[1].name.localeCompare(b[1].name))) {
      for (const c of (certs || {})[id] || []) rows.push({ studentId: id, student_name: s.name, block_id: c.block_id, block_name: c.block_name, earned_on: c.earned_on });
    }
    return rows;
  }

  // ---------- Large paste flags (local mode; paste-details.js holds the rule, teacher-api uses the same) ----------
  // This browser's paste flags (Store.pasteLog) with their details, for the Students page: { studentId: { unit:
  // [details, newest first] } }. An entry from before phase and homeworkId were kept is an older flag ("Not recorded").
  // Local mode has no homework, so a flag here is never in homework.
  function pasteFlagsFor(data, log) {
    const out = {};
    for (const id of Object.keys(data.students)) {
      const mine = (log || []).filter((f) => f.studentId === id && f.taskId);
      if (!mine.length) continue;
      const flags = mine.map((f) => ({ id: f.id, at: f.at, unit: f.unit, taskId: f.taskId, phase: f.phase || null, lines: f.lines,
        homeworkId: f.homeworkId || null, recorded: typeof f.phase === "string" }));
      const checks = data.attempts.filter((a) => a.studentId === id).map((a) => ({ at: a.at, taskId: a.taskId, kind: a.kind || "attempt",
        result: a.kind === "skip" ? "skipped" : a.result, phase: a.phase, code: typeof a.code === "string" ? a.code : null, codeDeleted: false }));
      out[id] = PasteDetails.byUnit(flags, checks, {});
    }
    return out;
  }
  // The server's answer (teacher-api paste_flags_for_class) in the same shape: { studentId: { unit: [details] } }.
  const pasteFlagsFromServer = (reply) => Object.fromEntries(((reply && reply.students) || []).map((s) =>
    [s.student_id, Object.fromEntries(s.units.map((u) => [u.unit, u.flags]))]));

  // ---------- Exam Mode (EM3): reports and the export ----------
  // data.exam: { studentId: [records as exam.js keeps them] } (backend mode: from exam_attempts; local mode: this browser's
  // Exam Mode records). -> [{ id, nickname, recs }] by name, for exam.js's classOverview and examBoards.
  const examStudents = (data) => Object.entries(data.students).sort((a, b) => a[1].name.localeCompare(b[1].name))
    .map(([id, s]) => ({ id, nickname: s.name, recs: ((data.exam || {})[id] || []) }));
  const EXAM_EXPORT_COLUMNS = ["section", "student", "pack", "rung_reached", "first_attempt_pct", "best_pct", "full_questions_tried", "paste_flagged",
    "question", "question_title", "mark_point", "mark_point_text", "missed", "of_students", "missed_pct", "always_true",
    "homework_due", "homework_tasks", "done", "complete", "exam_mode_tasks_done",
    // EM5: rung_reached is now the highest rung passed; pack_passed (rung 5 passed), the pack's secured score and band
    // (exam.js packSecured), and a mixed_set row per student with their mixed-set average.
    "pack_passed", "secured_pct", "secured_band", "mixed_set_pct", "mixed_set_questions"];
  // One CSV with four sections, the same numbers as the Reports page and the Exam Mode page:
  //   pack_score: one row per student and pack (the highest rung passed, passed or not, the secured score and band,
  //     first-attempt and best % on the full questions, the full questions tried, how many answers were paste-flagged;
  //     paste flags count towards no score);
  //   mixed_set (EM5): one row per student, their mixed-set average and how many mixed-set questions it is from;
  //   mark_point: the most-missed mark points of each full question (from first attempts);
  //   homework: each homework with the Exam Mode section, one row per student (homework.js's progress, the rule the
  //     server's homework report uses; exam_mode_tasks_done: how many of the done tasks were Exam Mode answers).
  // packs: exam-mode.json's packs. Exam: exam.js; Homework: homework.js. No codes, PINs or login codes.
  function examExportCsv(data, packs, Exam, Homework) {
    const students = examStudents(data);
    const o = Exam.classOverview(packs, students);
    const rows = [];
    const qTitle = (id) => { for (const p of packs) { const q = p.questions.find((x) => x.id === id); if (q) return q.title; } return id; };
    o.students.forEach((s) => packs.forEach((p) => {
      const c = s.packs[p.id];
      rows.push({ section: "pack_score", student: s.nickname, pack: p.id, rung_reached: c.reached, first_attempt_pct: c.first_pct == null ? "" : c.first_pct,
        best_pct: c.best_pct == null ? "" : c.best_pct, full_questions_tried: c.full_tried, paste_flagged: c.paste_flagged,
        pack_passed: c.passed ? "yes" : "no", secured_pct: c.secured == null ? "" : c.secured, secured_band: c.band || "" });
    }));
    o.students.forEach((s) => rows.push({ section: "mixed_set", student: s.nickname, mixed_set_pct: s.mixed_pct == null ? "" : s.mixed_pct, mixed_set_questions: s.mixed_count }));
    for (const m of o.missed) {
      const q = packs.flatMap((p) => p.questions).find((x) => x.id === m.question_id);
      for (const pt of m.points) {
        const mp = q && q.markPoints.find((x) => x.id === pt.id);
        rows.push({ section: "mark_point", pack: m.pack_id, question: m.question_id, question_title: qTitle(m.question_id), mark_point: pt.id, mark_point_text: mp ? mp.text : "",
          missed: pt.missed, of_students: m.students, missed_pct: pt.pct == null ? "" : pt.pct, always_true: m.always_true });
      }
    }
    for (const hw of (data.homework || []).filter((h) => Homework.coversExam(h))) {
      for (const s of students) {
        const p = Homework.progress(hw, (data.attempts || []).filter((a) => a.studentId === s.id), (data.pasteFlags || {})[s.id] || [], s.recs,
          (qid) => Exam.itemParts(packs, qid).length); // one task per whole rung (decision 30)
        rows.push({ section: "homework", student: s.nickname, homework_due: hw.due_on, homework_tasks: hw.task_count, done: Math.min(p.done, hw.task_count),
          complete: p.complete ? "yes" : "no", exam_mode_tasks_done: p.taskIds.filter((id) => /^exam:/.test(id)).length,
          paste_flagged: p.flagged.filter((f) => /^exam:/.test(f.taskId)).length });
      }
    }
    return toCsv(EXAM_EXPORT_COLUMNS.map((key) => ({ key })), rows);
  }

  return {
    examStudents, EXAM_EXPORT_COLUMNS, examExportCsv,
    pasteFlagsFor, pasteFlagsFromServer,
    certificatesFor, certificateRows,
    pointsByStudent, leaderboardStudents,
    FAILS_IN_A_ROW_ALERT, TOP_FAILED_TASKS, BUTTON_NAMES, PLACEMENT_STATUS, FULL_COLUMNS,
    collect, overviewRows, sortOverview, filterByName, taskStats, misconceptionStats, quickLook,
    detailRows, filterDetail, mostFailedTasks, workshop, BUILDER_MAX_TASKS, spreadLevels, buildSpread, swapOptions, addOptions, toCsv, fullExportRows, fullExportCsv, dataDictionaryCsv, assignmentStats,
    lastButtonPresses, ragOf, levelBand, SUMMARY_TILES, SUMMARY_ROWS, EXAM_CUTS, EXAM_BANDS, examBandOf, examLatestPct, examBandRows, examBandListHtml, examTileCounts, examKeyHtml, examTilesHtml, cellTileOf, unitCountText, scoreTable, studentAverage, sortScoreTable, studentDetail, classScoresCsv,
    overviewGroups, overviewCell, overviewAverage, overviewTablesHtml, pasteFlagHtml, PASTE_FLAGGED, levelShown, FAILURE_NAMES, failureName,
  };
});
