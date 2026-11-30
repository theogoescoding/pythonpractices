"use strict";

// The student view (app.html): student name and unit menu. (The old test-mode starting-level control is gone: a
// student can't set their own level or mark a unit completed from this page.)
// index.html is the public home page; its student buttons open app.html#join and app.html#signin.
// In backend mode (config.js), the name screen is replaced by joining a class or signing in with a code and PIN.
Store.whenReady(function () {
  const { UNITS, levelName } = self.Curriculum;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const backend = self.Backend && self.Backend.enabled ? self.Backend : null;

  Store.setupDisplaySettings();

  let tasks = null;

  // ---------- Backend mode: join a class or sign in ----------
  function showLanding(form) {
    $("units-screen").hidden = true;
    $("student-area").hidden = true;
    $("landing").hidden = false;
    $("landing-choices").hidden = !!form;
    for (const id of ["join-form", "resume-form", "new-login"]) $(id).hidden = id !== form;
    if (form === "join-form") $("join-class").focus();
    else if (form === "resume-form") $("resume-code").focus();
    else if (form === "new-login") $("new-login").focus();
  }

  function showError(id, message) {
    $(id).textContent = message;
    $(id).hidden = !message;
  }

  if (backend) {
    $("landing").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-show], button[data-back]");
      if (b) showLanding(b.dataset.show || null);
    });

    $("join-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const classCode = $("join-class").value.trim();
      const nickname = $("join-nickname").value.trim();
      if (!classCode || !nickname) return showError("join-error", "Please type the class code and a nickname.");
      const button = e.submitter || $("join-form").querySelector("button[type=submit]");
      button.disabled = true;
      const r = await backend.join(classCode, nickname);
      button.disabled = false;
      if (r.status !== 200) return showError("join-error", r.body.error || "Something went wrong. Please try again.");
      showError("join-error", "");
      $("join-form").reset();
      // Shown once. The PIN isn't kept anywhere in this browser.
      $("new-code").textContent = r.body.code.replace(/(\d{4})(\d{4})/, "$1 $2");
      $("new-pin").textContent = r.body.pin;
      showLanding("new-login");
    });

    $("new-login-done").addEventListener("click", () => {
      $("new-code").textContent = "";
      $("new-pin").textContent = "";
      location.reload(); // opens the unit menu with the new student's (empty) saved data
    });

    $("resume-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = $("resume-code").value.replace(/\s/g, "");
      const pin = $("resume-pin").value.trim();
      if (!/^\d{8}$/.test(code) || !/^\d{4}$/.test(pin)) return showError("resume-error", "Your code is 8 digits and your PIN is 4 digits.");
      const button = e.submitter || $("resume-form").querySelector("button[type=submit]");
      button.disabled = true;
      const r = await backend.resume(code, pin);
      button.disabled = false;
      $("resume-pin").value = "";
      if (r.status !== 200) return showError("resume-error", r.body.error || "Something went wrong. Please try again.");
      showError("resume-error", "");
      location.reload(); // loads this student's saved data
    });

    $("delete-area").hidden = false;
    $("leaderboard-link").hidden = false; // the class's leaderboards (leaderboard.html): backend mode only
    // Exam Mode only when the class has it on (EM2: the teacher's switch, or the stage's default). A server without the
    // switch sends nothing (null): then it shows, as before.
    const me = Store.currentStudent();
    $("exam-link").hidden = !!(me && Store.examMode(me.id) === false);
    $("change-name").textContent = "Not you? Sign out";
    // Changing my nickname: the PIN, then the same nickname rules and word filter as joining (student-api rename_me).
    const closeRename = () => { $("rename-form").hidden = true; $("rename-pin").value = ""; showError("rename-error", ""); $("rename-mine").focus(); };
    $("rename-mine").addEventListener("click", () => {
      $("rename-form").hidden = false;
      $("rename-nickname").value = (Store.currentStudent() || { name: "" }).name;
      $("rename-nickname").focus();
    });
    $("rename-cancel").addEventListener("click", closeRename);
    // The header's "Change nickname" link (review finding L5): opens the same form, at the bottom of the page.
    $("rename-link-area").hidden = false;
    $("rename-link").addEventListener("click", (e) => { e.preventDefault(); $("rename-mine").click(); });
    $("rename-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nickname = $("rename-nickname").value.trim();
      const pin = $("rename-pin").value.trim();
      if (!nickname) return showError("rename-error", "Type your new nickname.");
      if (!/^\d{4}$/.test(pin)) return showError("rename-error", "Type your 4-digit PIN.");
      $("rename-save").disabled = true;
      const r = await backend.renameMe(pin, nickname);
      $("rename-save").disabled = false;
      $("rename-pin").value = "";
      if (r.status !== 200) return showError("rename-error", r.body.error || "Couldn't change your nickname. Please try again.");
      location.reload(); // shows the new nickname everywhere on the page
    });
    $("delete-mine").addEventListener("click", () => { $("delete-confirm").hidden = false; $("delete-no").focus(); });
    $("delete-no").addEventListener("click", () => { $("delete-confirm").hidden = true; $("delete-mine").focus(); });
    $("delete-yes").addEventListener("click", async () => {
      $("delete-yes").disabled = true;
      const r = await backend.deleteMyProgress();
      $("delete-yes").disabled = false;
      $("delete-confirm").hidden = true;
      if (r.status !== 200) { $("delete-status").textContent = r.body.error || "Couldn't delete it. Please try again."; return; }
      showLanding(null);
      $("landing-choices").insertAdjacentHTML("afterbegin", '<p class="notice notice-up" role="status">' + esc(r.body.message) + "</p>");
    });
  }

  // ---------- Name screen ----------
  // The home page's buttons open app.html#join (New student) or app.html#signin (Returning student).
  const formFromHash = () => ({ "#join": "join-form", "#signin": "resume-form" })[location.hash] || null;

  function showNameScreen() {
    if (backend) return showLanding(formFromHash());
    const known = Object.entries(Store.students());
    const current = Store.currentStudent();
    $("units-screen").hidden = true;
    $("student-area").hidden = true;
    $("name-screen").hidden = false;
    $("name-error").hidden = true;
    $("name-input").value = "";
    $("known-students").hidden = known.length === 0;
    $("known-list").innerHTML = known.map(([id, s]) =>
      '<li><button type="button" class="secondary" data-id="' + esc(id) + '">' + esc(s.name) + "</button></li>").join("");
    $("name-cancel").hidden = !current;
    $("name-input").focus();
  }

  $("known-list").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-id]");
    if (!b) return;
    Store.setCurrent(b.dataset.id);
    showUnits();
  });

  $("name-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("name-input").value.trim();
    if (!name) {
      $("name-error").hidden = false;
      $("name-input").setAttribute("aria-invalid", "true");
      $("name-input").focus();
      return;
    }
    $("name-input").removeAttribute("aria-invalid");
    Store.addStudent(name);
    showUnits();
  });

  $("name-cancel").addEventListener("click", showUnits);
  $("change-name").addEventListener("click", async (e) => {
    e.preventDefault();
    if (backend) await backend.signOut(); // sends anything waiting, then clears this student from the browser
    showNameScreen();
  });

  // ---------- Unit menu ----------
  function unitLevel(progress, unitId) {
    const s = progress.units[unitId];
    return s ? s.level : null;
  }

  // ---------- Class assignments (backend mode) ----------
  // The open assignments of the student's class, as a module above the unit cards. Practice only. Each card opens the
  // assignment page (practice.html?assignment=), which lists every item: bank tasks, and Exam Mode questions (EM3; their
  // ids are in exam-mode.json), each opening in Exam Mode. "x done" counts both (EM3b, decision 29): a bank task once
  // passed there, an Exam Mode question once every part of it is done (exam.js assignmentItemDone; the server's
  // exam_done, joined with this browser's own Exam Mode records).
  let examPacks = null; // exam-mode.json's packs, once loaded (null until then: the server's exam_done is used alone)
  let examLoading = false;
  function renderAssignments(student) {
    const list = Store.assignments(student.id);
    const work = (id) => Store.loadAssignmentWork(student.id, id) || { tried: {} };
    const X = self.ExamMode;
    $("assignments").hidden = !list.length;
    if (list.length && !examPacks && !examLoading && X) {
      examLoading = true;
      fetch(X.DATA_URL, { cache: "no-cache" }).then((r) => r.json()).then((d) => { examPacks = d.packs; renderAssignments(student); }).catch(() => { /* the server's exam_done only */ });
    }
    const ex = (X && Store.readJson(X.STORAGE_PREFIX + student.id)) || {};
    $("assignment-list").innerHTML = list.map((a) => {
      const tried = work(a.id).tried || {};
      const examDone = examPacks ? X.examDoneIds(examPacks, a, ex.attempts || [], ex.modelSeen || {}) : (a.exam_done || []);
      const done = a.task_ids.filter((id) => tried[id] === "passed").length + examDone.length;
      return '<li><a class="unit-card assignment-card" href="practice.html?assignment=' + encodeURIComponent(a.id) + '">' +
        "<h3>" + esc(a.title) + "</h3>" + (a.description ? "<p>" + esc(a.description) + "</p>" : "") +
        '<p class="unit-meta"><span>' + a.task_ids.length + " task" + (a.task_ids.length === 1 ? "" : "s") + "</span><span><strong>" +
        (done >= a.task_ids.length ? "✓ Complete" : done ? done + " done" : "Not started") + "</strong></span></p></a></li>";
    }).join("");
  }

  // ---------- Homework (backend mode) ----------
  // A card for each homework of the student's class (as student-api last sent it): the due date, the units (or "Any
  // unit") and "x of y done", or "Complete" once done. Every card links through (decision 30): a card with one section is
  // a link to it (a unit opens in practice.html?unit=, Exam Mode opens exam.html); a card with several has a link for
  // each; "Any unit" goes to the unit list below. Any task in those units counts (homework.js). Local mode has no
  // homework, so the section stays hidden.
  const homeworkHref = (u) => (u === self.Homework.EXAM_SECTION ? "exam.html" : "practice.html?unit=" + encodeURIComponent(u));
  function renderHomework(student) {
    const list = backend ? Store.homework(student.id) : [];
    $("homework").hidden = !list.length;
    $("homework-list").innerHTML = list.map((hw) => {
      const units = hw.units || [];
      const late = !hw.complete && self.Homework.pastDue(hw);
      const name = (u) => self.Curriculum.studentUnitTitle(u);
      const whole = units.length === 1 ? homeworkHref(units[0]) : !units.length ? "#units-h" : null; // the whole card is the link
      const unitsHtml = units.length > 1 ? units.map((u) => '<a href="' + esc(homeworkHref(u)) + '">' + esc(name(u)) + "</a>").join(", ")
        : esc(units.length ? name(units[0]) : "Any unit");
      return '<li><' + (whole ? 'a href="' + esc(whole) + '"' : "div") + ' class="unit-card homework-card' + (hw.complete ? " homework-complete" : "") + '">' +
        "<h3>Due " + esc(self.Homework.longDate(hw.due_on)) + "</h3>" +
        '<p><span class="homework-label">Units:</span> ' + unitsHtml + "</p>" +
        (late ? '<p class="small">The due date has passed. New tasks no longer count.</p>' : "") +
        '<p class="unit-meta"><span>' + hw.task_count + " task" + (hw.task_count === 1 ? "" : "s") + "</span><span><strong>" +
        (hw.complete ? "✓ " : "") + esc(self.Homework.doneText(hw)) + "</strong></span></p></" + (whole ? "a" : "div") + "></li>";
    }).join("");
  }

  // ---------- Unit groups ----------
  // Groups a student has collapsed, remembered on this device only (collapse.js, shared with the teacher view).
  const COLLAPSED_KEY = "pythonPractice.collapsedGroups";
  let studentAttempts = []; // the student's attempts, for the secured scores on the unit cards
  let bandsShown = {};      // each secured unit's freshness band as drawn, for the tutorial's reminders (tour.js)

  // The units under their group headings (Curriculum.UNIT_GROUPS), in the same order as UNITS. A unit missing from
  // every group is still shown, in a last group, so no unit can disappear from the menu. A group with no units isn't shown.
  // The old Validation unit is only shown to a student who has started it (Curriculum.studentSeesUnit).
  function groupsToShow(progress, attempts) {
    const seen = UNITS.filter((u) => self.Curriculum.studentSeesUnit(u.id, progress, attempts));
    const listed = new Set(self.Curriculum.UNIT_GROUPS.flatMap((g) => g.units));
    const groups = self.Curriculum.UNIT_GROUPS.map((g) => Object.assign({}, g, { units: seen.filter((u) => g.units.includes(u.id)) }))
      .filter((g) => g.units.length);
    const others = seen.filter((u) => !listed.has(u.id));
    if (others.length) groups.push({ id: "other", title: "More units", units: others });
    return groups;
  }

  function renderUnits() {
    const student = Store.currentStudent();
    if (!tasks || !student) return; // still loading, or waiting for a name
    renderHomework(student);
    renderAssignments(student);
    const progress = Store.loadProgress(student.id);
    studentAttempts = Store.attempts(student.id);
    // Backend mode: the sections for the class's stage open by default and the rest start closed. When the stage
    // changes (or the first time), the open and closed sections start again from the stage; the student can still
    // open any section. Local mode has no class, so every section starts open as before.
    bandsShown = {};
    const stage = Store.classStage(student.id);
    if (stage) Collapse.resetForStage(COLLAPSED_KEY, stage, groupsToShow(progress, studentAttempts).map((g) => g.id).filter((id) => !self.Curriculum.stageGroups(stage).includes(id)));
    const collapsed = Collapse.collapsedIds(COLLAPSED_KEY);
    $("unit-list").innerHTML = groupsToShow(progress, studentAttempts).map((g) => {
      const open = !collapsed.includes(g.id);
      const list = (units, sub) => '<ul class="unit-list">' + units.map((u) => unitCard(u, progress, sub)).join("") + "</ul>";
      // Subsections (the A-level group's "Programming techniques"): a heading over each one's units, in their order.
      const subs = (g.subsections || []).map((s) => ({ id: s.id, title: s.title, units: g.units.filter((u) => s.units.includes(u.id)) })).filter((s) => s.units.length);
      const loose = g.units.filter((u) => !subs.some((s) => s.units.includes(u)));
      const body = subs.length
        ? (loose.length ? list(loose) : "") + subs.map((s) => '<section class="unit-subsection" aria-labelledby="sub-' + s.id + '-h">' +
          '<h4 class="subsection-heading" id="sub-' + s.id + '-h">' + esc(s.title) + "</h4>" + list(s.units, true) + "</section>").join("")
        : list(g.units);
      const count = '<span class="group-count">' + g.units.length + " unit" + (g.units.length === 1 ? "" : "s") + "</span>";
      return '<section class="unit-group" aria-labelledby="group-' + g.id + '-h">' +
        '<h3 class="group-heading" id="group-' + g.id + '-h">' + Collapse.buttonHtml(g.id, "group-" + g.id, esc(g.title), open, count) + "</h3>" +
        '<div class="group-body" id="group-' + g.id + '"' + (open ? "" : " hidden") + ">" + body + "</div></section>";
    }).join("");
    // The tutorial (tour.js): the walkthrough for a new student, or reminders of anything new since the last visit.
    if (self.Tour) self.Tour.home({
      studentId: student.id, backend: !!backend, units: UNITS.map((u) => ({ id: u.id, title: u.title })),
      started: UNITS.filter((u) => progress.units[u.id]).map((u) => u.id),
      placing: UNITS.filter((u) => progress.units[u.id] && needsPlacement(progress.units[u.id])).map((u) => u.id),
      assignments: Store.assignments(student.id).map((a) => ({ id: a.id, title: a.title })), bands: bandsShown,
    });
  }

  Collapse.wire($("unit-list"), COLLAPSED_KEY);

  // One unit's card: a link to practise it (every unit has tasks: tests/validate.js checks this). In a subsection
  // the card's heading is one level lower (h5), under the subsection's h4.
  function unitCard(u, progress, sub) {
    // Practice (bank) tasks only, as My progress counts them: placement tasks aren't counted (review finding B5).
    const count = tasks.filter((t) => t.unit === u.id && !isPlacementTask(t)).length;
    const h = sub ? "h5" : "h4";
    const title = "<" + h + ">" + esc(self.Curriculum.studentUnitTitle(u.id)) + "</" + h + "><p>" + esc(u.description) + "</p>" + (u.note ? '<p class="unit-note small">' + esc(u.note) + "</p>" : "");
    const s = progress.units[u.id];
    const level = unitLevel(progress, u.id);
    let levelText;
    if (level == null) levelText = u.noPlacement ? "Not started – you'll start at Level 1" : "Not started – a quick check will find your starting level";
    else if (needsPlacement(s)) levelText = "Quick check to finish";
    else levelText = "Your level: " + level + " (" + levelName(level, u.id) + ")" + (s.completedTop ? " ✓ completed" : "");
    // The unit's colour (secured.js, the same rules as the teacher sees): blue "Placement to do" until the placement
    // is done, then the level ramp ("Level N"), then the freshness ramp once secured (glowing gold at 100%, then its
    // colour and label as the score falls). A unit with a level 10 pass that isn't secured yet keeps its note.
    const placing = s && needsPlacement(s);
    const sec = s && !placing ? self.Secured.score(studentAttempts, u.id) : { secured: false };
    const colour = self.Secured.unitColour({ started: !!s, placed: !!s && !placing, level: s && s.level, secured: sec.secured, score: sec.score });
    const b = colour && colour.ramp === "freshness" ? colour.band : null;
    if (b) bandsShown[u.id] = { cls: b.cls, label: b.label, score: sec.score };
    const glow = sec.secured && sec.score >= 100;
    const passedTen = s && (s.passedTop || s.completedTop);
    const chip = colour && !b ? '<p class="secured-note"><span class="rag rag-' + colour.cls + '">' + esc(colour.label) + "</span></p>" : "";
    return '<li><a class="unit-card' + (glow ? " unit-complete" : b ? " unit-scored" : "") + '" href="practice.html?unit=' + encodeURIComponent(u.id) + '">' + title +
      '<p class="unit-meta"><span>' + count + " tasks</span><span><strong>" + esc(levelText) + "</strong></span></p>" +
      // Stars (prompt 23): five outlines on a placed unit, one filled each time it came back to 100% (secured.js).
      (s && !placing ? '<p class="unit-stars-row">' + self.Secured.starsHtml(self.Secured.stars(sec)) + "</p>" : "") +
      (b ? '<p class="secured-note"><span class="rag rag-' + colour.cls + '">' + esc(colour.label) + "</span>" +
        (sec.score < 100 ? ' <span class="small">One level 10 pass with no hints brings it back to 100%.</span>' : "") + "</p>"
        : chip + (passedTen ? '<p class="complete-note">★ Level 10 passed</p>' : "")) + "</a></li>";
  }

  function showUnits() {
    const student = Store.currentStudent();
    if (!student) return showNameScreen();
    $("name-screen").hidden = true;
    $("landing").hidden = true;
    $("units-screen").hidden = false;
    $("student-area").hidden = false;
    $("student-name").textContent = student.name;
    renderUnits();
  }

  // ---------- Start up ----------
  if (!Store.currentStudent()) showNameScreen(); // ask for the name before anything else, even while tasks load
  fetch("tasks.json")
    .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
    .then((data) => {
      tasks = data;
      if ($("name-screen").hidden) showUnits();
    })
    .catch(() => {
      tasks = [];
      $("unit-list").innerHTML = '<p class="problem">Couldn\'t load the tasks. Open this site through a local web server (see README.md) rather than double-clicking the file.</p>';
    });
  if (Store.currentStudent()) showUnits();
});
