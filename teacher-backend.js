// Backend mode for the teacher view (config.js BACKEND_ENABLED = true): sign-in, classes, students, codes and PINs.
// Teachers read their classes directly through Supabase (row-level security lets them see only their own and the ones
// shared with them, migration 0016; a shared class shows its owner, and only the owner can delete it or change its
// teachers), and use
// the teacher-api Edge Function for codes, PINs, placement resets and import. The class's data is turned into the same
// data object teacher-data.js uses in local mode (BackendRows.teacherData), so every page and export is unchanged.
// In local mode this file does nothing.

(function () {
  const config = self.APP_CONFIG || {};
  const enabled = !!(config.BACKEND_ENABLED && config.SUPABASE_URL && config.SUPABASE_ANON_KEY);
  if (!enabled) { self.TeacherBackend = { enabled: false }; return; }

  // The sign-in code (supabase-js 2.49.4): this site's copy first, then the CDN. The same file, so the same hash.
  const SUPABASE_JS = ["vendor/supabase/supabase.min.js", "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js"];
  const SUPABASE_JS_SRI = "sha384-2zrRDgDHSYB/GN3nFW3fsZXoxEhKIr3N2h63Tc6DEOB9JJdFIu8xMJT2Cph/gBil";
  const CLASS_KEY = "pyPractice.teacherClass.v1"; // the class last chosen (this browser only)
  const ENDING_SOON_DAYS = 30;
  const PAGE = 1000; // rows per request (the API's limit)
  const ATTEMPT_COLUMNS = "id, student_id, record_id, record_type, timestamp, unit, task_units, task_id, template_id, phase, task_type, " +
    "task_level, student_level_before, student_level_after, attempt_number, result, failure_category, failure_details, " +
    "misconception_matches, hints_used, hint_type, variant_fingerprint, failed_test_number, failed_test_inputs, " +
    "expected_output, student_output, student_error_type, student_error_kind, student_code, assignment_id";
  const ASSIGNMENT_COLUMNS = "id, class_id, title, description, task_ids, status, created_at, updated_at";
  const EVENT_COLUMNS = "id, student_id, record_id, record_type, timestamp, unit, task_id, student_level_before, student_level_after, " +
    "level_change_reason, button, placement_start_level, placement_results";
  // Exam Mode's rows (migration 0021, EM3: reports, the export, the Leaderboards page and the Assignments page). No code.
  const EXAM_COLUMNS = "id, student_id, record_id, timestamp, pack_id, question_id, rung, step, attempt_number, first, points, total, max, auto_total, auto_max, " +
    "notes, help_used, paste_flag, assignment_id";
  // EM5 (migration 0022): which time through (rungs passed) and mixed sets. Asked for when the server has them.
  const EXAM_COLUMNS_EM5 = EXAM_COLUMNS + ", visit_id, set_kind";
  const HOMEWORK_COLUMNS = "id, class_id, task_count, due_on, units, created_at";

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const day = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } } };

  let sb = null;
  let user = null;
  let myName = "";      // the signed-in teacher's name (teachers.name): "Issued by" on a certificate
  let classes = [];
  let current = null;   // the chosen class row
  let students = [];    // its students
  let codes = null;     // { student_id: code } after "Show codes"
  let onData = () => {};
  let onChange = () => {};

  function loadSupabase() {
    return new Promise((resolve, reject) => {
      if (self.supabase) return resolve(self.supabase);
      const from = (i) => {
        const s = document.createElement("script");
        s.src = SUPABASE_JS[i];
        s.integrity = SUPABASE_JS_SRI;
        s.crossOrigin = "anonymous";
        s.onload = () => resolve(self.supabase);
        s.onerror = () => {
          s.remove();
          if (i + 1 < SUPABASE_JS.length) from(i + 1);
          else reject(new Error("Couldn't load the sign-in code. Check your internet connection."));
        };
        document.head.appendChild(s);
      };
      from(0);
    });
  }

  function say(id, text, problem) {
    const el = $(id);
    el.textContent = text || "";
    el.hidden = !text;
    el.className = problem ? "problem" : text ? "notice notice-up" : "";
  }

  // Every row a query returns, a page at a time.
  async function all(query) {
    const rows = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await query().range(from, from + PAGE - 1);
      if (error) throw error;
      rows.push(...data);
      if (data.length < PAGE) return rows;
    }
  }

  async function teacherApi(action, body) {
    const { data } = await sb.auth.getSession();
    const token = data.session && data.session.access_token;
    try {
      const res = await fetch(config.SUPABASE_URL.replace(/\/$/, "") + "/functions/v1/teacher-api", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: config.SUPABASE_ANON_KEY, Authorization: "Bearer " + token },
        body: JSON.stringify(Object.assign({ action }, body)),
      });
      let json = {};
      try { json = await res.json(); } catch (e) { /* empty */ }
      return { status: res.status, body: json };
    } catch (e) {
      return { status: 0, body: { error: "Couldn't reach the server. Check your internet connection." } };
    }
  }

  // ---------- Signing in ----------
  function showAuth() {
    const signup = location.hash === "#signup";
    $("tb-auth").hidden = false;
    $("tb-classes").hidden = true;
    $("teacher-main").hidden = true;
    $("tb-signin-form").hidden = signup;
    $("tb-signup-form").hidden = !signup;
    $("tb-auth-h").textContent = signup ? "Create a teacher account" : "Teacher sign-in";
    (signup ? $("tb-new-name") : $("tb-email")).focus();
  }

  function wireAuth() {
    $("tb-to-signup").addEventListener("click", (e) => { e.preventDefault(); location.hash = "signup"; showAuth(); });
    $("tb-to-signin").addEventListener("click", (e) => { e.preventDefault(); location.hash = "signin"; showAuth(); });

    $("tb-signin-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const { error } = await sb.auth.signInWithPassword({ email: $("tb-email").value.trim(), password: $("tb-password").value });
      $("tb-password").value = "";
      if (error) return say("tb-auth-status", /confirm/i.test(error.message)
        ? "Please confirm your email first: open the link in the email we sent you." : "That email or password isn't right.", true);
      say("tb-auth-status", "");
      await afterSignIn();
    });

    $("tb-signup-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = $("tb-new-name").value.trim();
      const email = $("tb-new-email").value.trim();
      const password = $("tb-new-password").value;
      if (!name || !email || password.length < 10) return say("tb-auth-status", "Please give your name, your email and a password of at least 10 characters.", true);
      if (password !== $("tb-new-password2").value) return say("tb-auth-status", "The two passwords aren't the same. Please type them again.", true);
      $("tb-new-password2").value = "";
      const { data, error } = await sb.auth.signUp({ email, password,
        options: { data: { name }, emailRedirectTo: location.origin + location.pathname } });
      $("tb-new-password").value = "";
      if (error) return say("tb-auth-status", error.message, true);
      if (data.session) return afterSignIn(); // email confirmation turned off
      say("tb-auth-status", "Nearly done: we've sent a link to " + email + ". Open it to confirm your email, then sign in here and create your first class.");
    });

    $("tb-signout").addEventListener("click", async () => {
      await sb.auth.signOut();
      user = null; current = null; students = []; codes = null;
      location.hash = "signin";
      showAuth();
    });
  }

  // Shows the sign-in panel with the server's reason, so a failure is never silent.
  function showAuthProblem(what, error) {
    $("tb-auth").hidden = false;
    $("tb-classes").hidden = true;
    say("tb-auth-status", what + " (" + (error.message || error.code || "unknown error") + "). Please try again.", true);
  }

  // The teachers row is made the first time a confirmed teacher signs in.
  async function afterSignIn() {
    const { data } = await sb.auth.getUser();
    user = data.user;
    if (!user) return showAuth();
    const mine = await sb.from("teachers").select("id, name").eq("id", user.id).maybeSingle();
    if (mine.error) return showAuthProblem("Couldn't load your account", mine.error);
    if (!mine.data) {
      const made = await sb.from("teachers").insert({ id: user.id, name: (user.user_metadata && user.user_metadata.name) || user.email });
      if (made.error) return showAuthProblem("Couldn't finish setting up your account", made.error);
    }
    $("tb-auth").hidden = true;
    $("tb-classes").hidden = false;
    $("teacher-main").hidden = false;
    $("tb-who").textContent = (mine.data && mine.data.name) || user.email;
    myName = (mine.data && mine.data.name) || (user.user_metadata && user.user_metadata.name) || user.email;
    if (["#signin", "#signup"].includes(location.hash)) history.replaceState(null, "", location.pathname + "#students");
    await loadClasses(store.get(CLASS_KEY));
  }

  // ---------- Classes ----------
  // A server without migration 0013 has no classes.stage column: classes then load without it (every class is GCSE).
  const noStage = self.ClassCreate.noStage; // class-create.js: the one rule
  let stageOnServer = true;
  // Row-level security returns the teacher's own classes and the ones shared with them (migration 0016), each with its
  // owner's name (the "teacher reads co-teachers' names" policy; a server without 0016 has only the teacher's own).
  const OWNER = ", owner:teachers!classes_teacher_id_fkey(name)";
  const classQuery = (stage, owner) => sb.from("classes")
    .select("id, name, class_code, end_of_year, created_at, teacher_id" + (stage ? ", stage" : "") + (owner ? OWNER : "")).order("name");
  // A class shared with this teacher, rather than one they made.
  const sharedLabel = (c) => "Shared with you by " + (c.ownerName || "another teacher");
  async function loadClasses(chooseId) {
    let r = await classQuery(true, true);
    if (r.error && !noStage(r.error)) r = await classQuery(true, false);
    if (r.error && noStage(r.error)) { stageOnServer = false; r = await classQuery(false, true); if (r.error) r = await classQuery(false, false); }
    if (r.error) return say("tb-status", "Couldn't load your classes. Please try again.", true);
    classes = r.data.map((c) => Object.assign({ stage: self.Curriculum.DEFAULT_STAGE }, c, { stage: c.stage || self.Curriculum.DEFAULT_STAGE,
      owned: c.teacher_id === user.id, ownerName: (c.owner && c.owner.name) || "" }));
    // Exam Mode's switch (migration 0021: true, false, or null to follow the stage), read on its own so that a server
    // without it still loads the classes (every class then follows its stage).
    const ex = await sb.from("classes").select("id, exam_mode");
    for (const c of classes) {
      const row = ex.error ? null : (ex.data || []).find((x) => x.id === c.id);
      c.exam_mode = row && typeof row.exam_mode === "boolean" ? row.exam_mode : null;
    }
    $("tb-class").innerHTML = classes.map((c) => '<option value="' + c.id + '">' + esc(c.name) + (c.owned ? "" : " (" + esc(sharedLabel(c)) + ")") + "</option>").join("");
    const soon = classes.filter((c) => (new Date(c.end_of_year + "T00:00:00") - Date.now()) / 86400000 <= ENDING_SOON_DAYS);
    $("tb-ending").hidden = !soon.length;
    $("tb-ending").innerHTML = "<strong>Ending within " + ENDING_SOON_DAYS + " days:</strong> " +
      soon.map((c) => esc(c.name) + " (" + esc(day(c.end_of_year)) + ")").join(", ") +
      ". On its end date a class is deleted with all its students' data. Export it first if you need to keep it.";
    $("tb-class").disabled = !classes.length;
    if (!classes.length) {
      current = null;
      $("tb-class-info").hidden = true;
      say("tb-status", "You don't have a class yet. Create your first class on the Classes page.");
      if (!/^#classes/.test(location.hash)) location.hash = "classes";
      onChange();
      $("tb-new-class-name").focus();
      return;
    }
    const pick = classes.find((c) => c.id === chooseId) || classes[0];
    $("tb-class").value = pick.id;
    await chooseClass(pick.id);
  }

  async function chooseClass(id) {
    current = classes.find((c) => c.id === id) || null;
    codes = null;
    $("tb-copy-codes").hidden = true;
    $("tb-pin-result").innerHTML = "";
    if (!current) return;
    store.set(CLASS_KEY, id);
    $("tb-class-info").hidden = false;
    $("teacher-main").hidden = false;
    $("tb-code").textContent = current.class_code;
    $("tb-end").textContent = day(current.end_of_year);
    $("tb-class-name").value = current.name;
    $("tb-stage").value = current.stage;
    say("tb-status", "");
    // A shared class: who owns it. Deleting it, and adding or removing teachers, are for its owner only.
    $("tb-shared-note").hidden = current.owned;
    $("tb-shared-note").textContent = current.owned ? "" : sharedLabel(current) + ".";
    $("tb-delete-section").hidden = !current.owned;
    $("tb-add-teacher").hidden = !current.owned;
    $("tb-add-teacher-help").hidden = !current.owned;
    renderImportArea();
    loadTeachers(); // the Teachers panel (teacher-api list_co_teachers), alongside the class's data
    await loadClassData();
  }

  // ---------- Teachers on the class (sharing, migration 0016) ----------
  // Everyone on the class sees the list, owner first and marked. The owner also gets "Add a teacher" and a Remove
  // button next to each co-teacher.
  let teachers = [];
  const OLD_SERVER_SHARING = "Sharing a class needs the newest version of the server. It will work once it has been updated.";
  const sharingError = (r, fallback) => (r.status === 400 && !r.body.problem && /Something went wrong/.test(r.body.error || "") ? OLD_SERVER_SHARING : r.body.error || fallback);
  async function loadTeachers() {
    const cls = current;
    teachers = [];
    $("tb-teachers").innerHTML = '<li class="small">Loading…</li>';
    say("tb-teachers-status", "");
    const r = await teacherApi("list_co_teachers", { class_id: cls.id });
    if (current !== cls) return; // another class was chosen meanwhile
    if (r.status !== 200) { $("tb-teachers").innerHTML = ""; return say("tb-teachers-status", sharingError(r, "Couldn't load this class's teachers."), true); }
    teachers = r.body.teachers || [];
    renderTeachers();
  }
  function renderTeachers() {
    const mine = current && current.owned;
    $("tb-teachers").innerHTML = teachers.map((t) => '<li class="teacher-row"><span class="teacher-who"><strong>' + esc(t.name) + "</strong>" +
      (t.owner ? ' <span class="flag">Owner</span>' : "") + (user && t.teacher_id === user.id ? ' <span class="small">(you)</span>' : "") +
      (t.email ? ' <span class="small teacher-email">' + esc(t.email) + "</span>" : "") + "</span>" +
      (mine && !t.owner ? '<span class="teacher-actions"><button type="button" class="secondary" data-remove-teacher="' + esc(t.teacher_id) + '">Remove</button>' +
        '<span data-remove-confirm="' + esc(t.teacher_id) + '" hidden> Remove ' + esc(t.name) + " from this class? " +
        '<button type="button" class="danger" data-remove-yes="' + esc(t.teacher_id) + '">Yes, remove</button> ' +
        '<button type="button" class="secondary" data-remove-no="' + esc(t.teacher_id) + '">Cancel</button></span></span>' : "") + "</li>").join("") ||
      '<li class="small">No teachers listed.</li>';
  }
  function wireTeachers() {
    $("tb-add-teacher").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = $("tb-add-teacher-email").value.trim();
      if (!email) return say("tb-teachers-status", "Type the other teacher's email address.", true);
      $("tb-add-teacher-save").disabled = true;
      const r = await teacherApi("add_co_teacher", { class_id: current.id, email });
      $("tb-add-teacher-save").disabled = false;
      if (r.status !== 200) return say("tb-teachers-status", sharingError(r, "Couldn't add that teacher. Please try again."), true);
      $("tb-add-teacher-email").value = "";
      teachers = r.body.teachers || teachers;
      renderTeachers();
      say("tb-teachers-status", r.body.added.name + " can now use this class. It appears in their class list the next time they open the teacher view.");
    });
    $("tb-teachers").addEventListener("click", async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const confirmEl = (id) => $("tb-teachers").querySelector('[data-remove-confirm="' + id + '"]');
      if (b.dataset.removeTeacher) { confirmEl(b.dataset.removeTeacher).hidden = false; return; }
      if (b.dataset.removeNo) { confirmEl(b.dataset.removeNo).hidden = true; return; }
      if (!b.dataset.removeYes) return;
      const t = teachers.find((x) => x.teacher_id === b.dataset.removeYes);
      b.disabled = true;
      const r = await teacherApi("remove_co_teacher", { class_id: current.id, teacher_id: b.dataset.removeYes });
      if (r.status !== 200) { b.disabled = false; return say("tb-teachers-status", sharingError(r, "Couldn't remove that teacher. Please try again."), true); }
      teachers = r.body.teachers || teachers.filter((x) => x.teacher_id !== b.dataset.removeYes);
      renderTeachers();
      say("tb-teachers-status", (t ? t.name : "That teacher") + " has been removed from this class. Their own classes are not changed.");
    });
  }

  // Reads the class's students and all their data, and hands the teacher view the same data object as local mode.
  async function loadClassData() {
    if (!current) return;
    try {
      const inClass = (table, columns) => () => sb.from(table).select(columns + ", students!inner(class_id)")
        .eq("students.class_id", current.id).order("id");
      // A server without migration 0005 has no assignments table or assignment_id column: the class still loads.
      const noAssignments = (e) => e && (e.code === "42P01" || e.code === "42703" || e.code === "PGRST200" || e.code === "PGRST205" || /assignment/.test(e.message || ""));
      const attemptsQuery = all(inClass("attempts", ATTEMPT_COLUMNS))
        .catch((e) => { if (noAssignments(e)) return all(inClass("attempts", ATTEMPT_COLUMNS.replace(", assignment_id", ""))); throw e; });
      const assignmentsQuery = all(() => sb.from("assignments").select(ASSIGNMENT_COLUMNS).eq("class_id", current.id).order("created_at", { ascending: false }).order("id"))
        .catch((e) => { if (noAssignments(e)) return []; throw e; });
      // Exam Mode's rows and the class's homework (EM3): a server without migration 0021 (or 0018) has none, and the class
      // still loads.
      // A server without migration 0022 has no visit_id or set_kind: the rows are read without them.
      const examQuery = all(inClass("exam_attempts", EXAM_COLUMNS_EM5)).catch(() => all(inClass("exam_attempts", EXAM_COLUMNS))).catch(() => []);
      const homeworkQuery = all(() => sb.from("homework").select(HOMEWORK_COLUMNS).eq("class_id", current.id).order("due_on").order("id")).catch(() => []);
      const [st, progress, attempts, events, assignments, examRows, homework] = await Promise.all([
        all(() => sb.from("students").select("id, nickname, created_at, imported, locked_until").eq("class_id", current.id).order("created_at").order("id")),
        all(() => sb.from("progress").select("student_id, unit, state, students!inner(class_id)").eq("students.class_id", current.id).order("student_id").order("unit")),
        attemptsQuery,
        all(inClass("events", EVENT_COLUMNS)),
        assignmentsQuery,
        examQuery,
        homeworkQuery,
      ]);
      students = st;
      renderStudents();
      const data = BackendRows.teacherData({ students: st, progress, attempts, events }, self.Curriculum.UNITS);
      data.assignments = assignments; // the class's assignments (teacher.js Assignments page)
      // EM3: each student's Exam Mode records (as exam.js keeps them), the class's homework and each student's paste flags
      // (homework.js's progress for the Exam Mode export, the same rule as the server's homework report).
      data.exam = {};
      data.examSeen = {}; // EM3b: the answers each student has shown ({ exam_model_seen task id: true }), for an assignment's "Done"
      data.pasteFlags = {};
      for (const s of st) {
        data.exam[s.id] = examRows.filter((r) => r.student_id === s.id).map((r) => self.ExamMode.fromServerRow(r));
        data.examSeen[s.id] = Object.fromEntries(events.filter((e) => e.student_id === s.id && e.record_type === "exam_model_seen" && e.task_id).map((e) => [e.task_id, true]));
        data.pasteFlags[s.id] = events.filter((e) => e.student_id === s.id && e.record_type === "paste_flag")
          .map((e) => ({ at: e.timestamp, unit: e.unit, units: [e.unit], taskId: e.task_id }));
      }
      data.homework = homework;
      onData(data);
    } catch (e) {
      say("tb-status", "Couldn't load this class's data. Please try again.", true);
    }
  }

  function renderStudents() {
    $("tb-students").innerHTML = students.length ? students.map((s) => {
      const locked = s.locked_until && Date.parse(s.locked_until) > Date.now();
      return '<tr><th scope="row">' + esc(s.nickname) + "</th><td>" +
        (codes ? '<span class="class-code">' + esc((codes[s.id] || "").replace(/(\d{4})(\d{4})/, "$1 $2")) + "</span>" : '<span class="small">hidden</span>') +
        "</td><td>" + (s.imported ? "Imported from an export" : "Joined with the class code") + "</td><td>" + (locked ? '<span class="flag flag-alert">Locked (too many wrong PINs)</span>' : "Set") +
        '</td><td><button type="button" class="secondary" data-pin="' + s.id + '">Reset PIN</button> ' +
        '<button type="button" class="secondary" data-delete="' + s.id + '">Remove</button>' +
        '<span data-confirm="' + s.id + '" hidden> Remove ' + esc(s.nickname) + " and all their data for good? " +
        '<button type="button" class="danger" data-delete-yes="' + s.id + '">Yes, remove</button> ' +
        '<button type="button" class="secondary" data-delete-no="' + s.id + '">Cancel</button></span></td></tr>';
    }).join("") : '<tr><td colspan="5">No students yet. They join with the class code ' + esc(current.class_code) + ".</td></tr>";
  }

  function wireClasses() {
    $("tb-class").addEventListener("change", () => chooseClass($("tb-class").value));
    $("tb-reload").addEventListener("click", loadClassData);

    $("tb-new-class").addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = $("tb-new-class-name").value.trim();
      const stage = $("tb-new-class-stage").value;
      if (!name) return say("tb-status", "Please type a name for the class.", true);
      // class-create.js: the same rule as "Create several classes" (the stage, and a server without 0013 or 0014).
      const r = await self.ClassCreate.createClass(sb, name, stage, stageOnServer);
      stageOnServer = r.stageOnServer;
      const stageRefused = r.stageRefused;
      // The server's reason, when it gives one, so the teacher (and Theo) can see why.
      const reason = r.reason;
      if (!r.ok) return say("tb-status", "Couldn't create the class" + (reason ? " (" + reason + ")" : "") + ". Please try again.", true);
      $("tb-new-class-name").value = "";
      await loadClasses(r.id);
      say("tb-status", "Class " + name + " created. Its class code is " + r.class_code + ": give it to your students so they can join." +
        (!stageOnServer ? " (The server doesn't store a class's stage yet, so it is shown as GCSE.)"
          : stageRefused && stage !== self.Curriculum.DEFAULT_STAGE ? " (The server can't save its stage yet (it needs migration 0014), so it was made as GCSE.)" : ""));
      location.hash = "students";
    });

    // Create several classes (prompt 26): the names (commas or new lines) are checked first (class-create.js planBatch:
    // at most 10, none twice, none the teacher already has), then each class is made with the same rule as one class.
    // The summary lists the classes made, with their codes, and the names refused, with why.
    $("tb-new-classes").addEventListener("submit", async (e) => {
      e.preventDefault();
      const plan = self.ClassCreate.planBatch($("tb-new-classes-names").value, classes.map((c) => c.name));
      const stage = $("tb-new-classes-stage").value;
      if (!plan.names.length && !plan.refused.length) return say("tb-batch-status", "Type the class names, separated by commas or new lines.", true);
      $("tb-new-classes-save").disabled = true;
      say("tb-batch-status", plan.names.length ? "Creating " + plan.names.length + (plan.names.length === 1 ? " class…" : " classes…") : "");
      const done = plan.names.length ? await self.ClassCreate.createClasses(sb, plan.names, stage, stageOnServer) : { created: [], failed: [], stageOnServer, stageRefused: false };
      stageOnServer = done.stageOnServer;
      $("tb-new-classes-save").disabled = false;
      if (done.created.length) await loadClasses(current ? current.id : done.created[0].id);
      const notMade = plan.refused.concat(done.failed.map((f) => ({ name: f.name, reason: "the server refused it" + (f.reason ? " (" + f.reason + ")" : "") })));
      say("tb-batch-status", "");
      $("tb-batch-result").innerHTML =
        (done.created.length ? "<p><strong>" + (done.created.length === 1 ? "1 class created." : done.created.length + " classes created.") + "</strong> Give each class its code.</p>" +
          '<ul class="batch-list">' + done.created.map((c) => "<li>" + esc(c.name) + ': <strong class="class-code">' + esc(c.class_code) + "</strong></li>").join("") + "</ul>"
          : "<p><strong>No classes were created.</strong></p>") +
        (notMade.length ? "<p><strong>Not created:</strong></p><ul class=\"batch-list\">" + notMade.map((r) => "<li>" + esc(r.name) + ": " + esc(r.reason) + ".</li>").join("") + "</ul>" : "") +
        (done.created.length && !stageOnServer ? '<p class="small">The server doesn\'t store a class\'s stage yet, so they are shown as GCSE.</p>'
          : done.created.length && done.stageRefused && stage !== self.Curriculum.DEFAULT_STAGE ? '<p class="small">The server can\'t save their stage yet (it needs migration 0014), so they were made as GCSE.</p>' : "");
      if (done.created.length) $("tb-new-classes-names").value = notMade.map((r) => r.name).join("\n");
    });

    $("tb-rename-class").addEventListener("click", async () => {
      const name = $("tb-class-name").value.trim();
      if (!name) return say("tb-status", "Please type a name for the class.", true);
      const r = await sb.from("classes").update({ name }).eq("id", current.id);
      if (r.error) return say("tb-status", "Couldn't rename the class. Please try again.", true);
      await loadClasses(current.id);
      say("tb-status", "The class is now called " + name + ".");
    });

    $("tb-stage-save").addEventListener("click", async () => {
      const stage = $("tb-stage").value;
      if (!stageOnServer) return say("tb-status", "The server doesn't store a class's stage yet (it needs migration 0013). Every class is shown as GCSE until then.", true);
      const r = await sb.from("classes").update({ stage }).eq("id", current.id);
      if (r.error) return say("tb-status", noStage(r.error) ? "The server doesn't store a class's stage yet (it needs migration 0013)." : "Couldn't change the stage. Please try again.", true);
      await loadClasses(current.id);
      say("tb-status", "Stage changed to " + self.Curriculum.stageOf(stage).label + ". Your students' unit menu opens the " + self.Curriculum.stageOf(stage).label + " sections the next time they open the app.");
    });

    $("tb-show-codes").addEventListener("click", async () => {
      const r = await teacherApi("reveal_codes", { class_id: current.id });
      if (r.status !== 200) return say("tb-status", r.body.error || "Couldn't show the codes.", true);
      codes = Object.fromEntries(r.body.codes.map((c) => [c.student_id, c.code]));
      $("tb-copy-codes").hidden = !r.body.codes.length;
      $("tb-copy-codes").onclick = () => copy(r.body.codes.map((c) => c.nickname + "\t" + c.code).join("\n"), "tb-status");
      renderStudents();
    });

    $("tb-students").addEventListener("click", async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const s = (id) => students.find((x) => x.id === id);
      const confirmEl = (id) => $("tb-students").querySelector('[data-confirm="' + id + '"]');
      if (b.dataset.pin) {
        const r = await resetPin(b.dataset.pin);
        if (r.error) return say("tb-status", r.error, true);
        $("tb-pin-result").innerHTML = '<p class="notice notice-up">New PIN for <strong>' + esc(r.nickname) + "</strong>: " +
          '<strong class="class-code">' + esc(r.pin) + "</strong>. Give it to them now: it won't be shown again. Any lock is cleared.</p>";
      } else if (b.dataset.delete) {
        confirmEl(b.dataset.delete).hidden = false;
      } else if (b.dataset.deleteNo) {
        confirmEl(b.dataset.deleteNo).hidden = true;
      } else if (b.dataset.deleteYes) {
        const name = s(b.dataset.deleteYes).nickname;
        const r = await removeStudent(b.dataset.deleteYes);
        if (r.error) return say("tb-status", r.error, true);
        say("tb-status", name + " and all their data have been deleted.");
      }
    });

    $("tb-delete-class").addEventListener("click", () => { $("tb-delete-confirm").hidden = false; $("tb-delete-name").focus(); });
    $("tb-delete-no").addEventListener("click", () => { $("tb-delete-confirm").hidden = true; $("tb-delete-name").value = ""; });
    $("tb-delete-yes").addEventListener("click", async () => {
      if ($("tb-delete-name").value.trim() !== current.name) return say("tb-status", "Type the class name exactly as it is shown to delete it.", true);
      const name = current.name;
      if (!current.owned) return say("tb-status", "Only the teacher who made this class can delete it.", true);
      // Row-level security lets only the owner delete a class: a shared class deletes nothing (no rows come back).
      const r = await sb.from("classes").delete().eq("id", current.id).select("id");
      if (r.error) return say("tb-status", "Couldn't delete the class.", true);
      if (!r.data || !r.data.length) return say("tb-status", "Only the teacher who made this class can delete it.", true);
      $("tb-delete-confirm").hidden = true;
      $("tb-delete-name").value = "";
      await loadClasses();
      say("tb-status", "The class " + name + ", its students and all their data have been deleted.");
    });
  }

  // ---------- Import a full export (section 8) ----------
  const IMPORT_STUDENTS_PER_CALL = 10;
  const IMPORT_ROWS_PER_CALL = { progress: 200, passed: 500, attempts: 150, events: 500 }; // keeps each call under 1 MB
  let imp = null; // { planned, names: [{ file_id, inFile, nickname, status, message }], checkedOk }

  function renderImportArea() {
    // Its heading, "Import a full export", is in teacher.html: the part has its own closed section (review finding L3).
    $("tb-import").innerHTML =
      '<p class="small">Adds a full-data export (python-practice-full-data-….csv, made with "Full attempt log (CSV)" before the class used the server) to this class. ' +
      "Each student in the file who isn't in the class yet gets a login code and PIN. Importing the same file twice adds nothing new.</p>" +
      '<p><label>Choose the CSV file <input type="file" id="imp-file" accept=".csv,text/csv"></label></p>' +
      '<p id="imp-status" role="status"></p><div id="imp-names"></div><div id="imp-result"></div>';
    $("imp-file").addEventListener("change", readImportFile);
    imp = null;
  }

  async function readImportFile() {
    const file = $("imp-file").files[0];
    $("imp-result").innerHTML = "";
    if (!file) return;
    const rows = BackendImport.parseCsv(await file.text());
    if (!rows) { imp = null; $("imp-names").innerHTML = ""; return say("imp-status", "That file isn't a full-data export. Use the file made by \"Full attempt log (CSV)\".", true); }
    const tasks = await fetch("tasks.json").then((r) => r.json()).catch(() => []);
    const planned = BackendImport.plan(rows, tasks);
    imp = { planned, checkedOk: false, names: planned.students.map((s) => ({ file_id: s.file_id, inFile: s.nickname, nickname: s.nickname })) };
    say("imp-status", rows.length + " rows for " + planned.students.length + " students. Checking the nicknames…");
    await checkImportNames();
  }

  // Asks the server about every nickname (saves nothing) and shows which need renaming.
  async function checkImportNames() {
    const r = await teacherApi("import_check", { class_id: current.id, students: imp.names.map((n) => ({ file_id: n.file_id, nickname: n.nickname })) });
    if (r.status !== 200) return say("imp-status", r.body.error || "Couldn't check the nicknames.", true);
    r.body.students.forEach((s, i) => Object.assign(imp.names[i], { nickname: s.nickname, status: s.status, message: s.message }));
    imp.checkedOk = r.body.ok;
    const flagged = imp.names.filter((n) => !["new", "existing"].includes(n.status)).length;
    say("imp-status", flagged ? flagged + " nickname" + (flagged === 1 ? " needs" : "s need") + " changing before anything can be imported. Nothing has been saved."
      : "All nicknames are fine. Check the list, then import.", !!flagged);
    $("imp-names").innerHTML = '<div class="table-wrap"><table><thead><tr><th scope="col">Name in the file</th><th scope="col">Nickname in this class</th><th scope="col">Status</th></tr></thead><tbody>' +
      imp.names.map((n, i) => {
        const bad = !["new", "existing"].includes(n.status);
        return "<tr" + (bad ? ' class="row-alert"' : "") + "><td>" + esc(n.inFile) + '</td><td><input type="text" class="text-input" data-imp-name="' + i + '" value="' + esc(n.nickname) +
          '" maxlength="40" aria-label="Nickname for ' + esc(n.inFile) + '"' + (bad ? ' aria-invalid="true"' : "") + "></td><td>" + esc(n.message) + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<p class="teacher-controls"><button type="button" id="imp-recheck" class="secondary">Check the nicknames again</button>' +
      '<button type="button" id="imp-go" class="primary"' + (imp.checkedOk ? "" : " disabled") + ">Import " + imp.planned.students.length + " students</button></p>";
    $("imp-names").querySelectorAll("input[data-imp-name]").forEach((el) => el.addEventListener("input", () => {
      imp.names[+el.dataset.impName].nickname = el.value; // only trimmed when checked; nothing is changed for the teacher
      imp.checkedOk = false;
      $("imp-go").disabled = true;
    }));
    $("imp-recheck").addEventListener("click", checkImportNames);
    $("imp-go").addEventListener("click", runImport);
  }

  const chunks = (list, n) => { const out = []; for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n)); return out; };

  async function runImport() {
    if (!imp || !imp.checkedOk) return;
    $("imp-go").disabled = true;
    $("imp-recheck").disabled = true;
    const names = imp.names.map((n) => ({ file_id: n.file_id, nickname: n.nickname }));
    const made = [];
    const idOf = {};
    try {
      for (const part of chunks(names, IMPORT_STUDENTS_PER_CALL)) {
        say("imp-status", "Adding students… (" + made.length + " of " + names.length + ")");
        const r = await teacherApi("import_students", { class_id: current.id, students: part, all_nicknames: names.map((n) => n.nickname) });
        if (r.status !== 200) throw new Error(r.body.error || "Couldn't add the students.");
        for (const s of r.body.students) { idOf[s.file_id] = s.student_id; made.push(s); }
      }
      const built = BackendImport.rebuild(imp.planned, self.freshUnitState);
      const withId = (list) => list.filter((r) => idOf[r.file_id]).map(({ file_id, ...rest }) => Object.assign(rest, { student_id: idOf[file_id] }));
      const total = { progress: [0, 0], passed: [0, 0], attempts: [0, 0, []], events: [0, 0, []] };
      const send = { progress: withId(built.progress), passed: withId(built.passed), attempts: withId(imp.planned.attempts), events: withId(imp.planned.events) };
      for (const kind of ["progress", "passed", "attempts", "events"]) {
        for (const part of chunks(send[kind], IMPORT_ROWS_PER_CALL[kind])) {
          say("imp-status", "Importing " + kind + "…");
          const r = await teacherApi("import_data", { class_id: current.id, [kind]: part });
          if (r.status !== 200) throw new Error(r.body.error || "Couldn't import the " + kind + ".");
          const c = r.body[kind];
          total[kind][0] += c.saved; total[kind][1] += c.skipped;
          if (c.rejected) total[kind][2].push(...c.rejected);
        }
      }
      showImportResult(made, total, built.report);
    } catch (e) {
      say("imp-status", e.message + " You can import the same file again: anything already imported is skipped.", true);
      $("imp-recheck").disabled = false;
    }
    $("imp-file").value = ""; // so choosing the same file again starts a new import
    await loadClassData();
  }

  function showImportResult(made, total, report) {
    const fresh = made.filter((s) => s.new);
    const li = (items) => "<ul>" + items.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
    const counts = (k, label) => label + ": " + total[k][0] + " added" + (total[k][1] ? ", " + total[k][1] + " already there" : "") +
      (total[k][2] && total[k][2].length ? ", " + total[k][2].length + " not accepted" : "");
    say("imp-status", "Import finished.");
    $("imp-names").innerHTML = "";
    $("imp-result").innerHTML =
      (fresh.length ? "<h4>New students: give each one their code and PIN</h4>" +
        '<p class="small">This is the only time these PINs are shown. Codes can be shown again with "Show codes"; PINs can only be reset.</p>' +
        '<div class="table-wrap"><table><thead><tr><th scope="col">Nickname</th><th scope="col">Code</th><th scope="col">PIN</th></tr></thead><tbody>' +
        fresh.map((s) => "<tr><td>" + esc(s.nickname) + '</td><td class="class-code">' + esc(s.code.replace(/(\d{4})(\d{4})/, "$1 $2")) + '</td><td class="class-code">' + esc(s.pin) + "</td></tr>").join("") +
        '</tbody></table></div><p><button type="button" id="imp-copy" class="secondary">Copy codes and PINs</button></p>' : "") +
      (made.length > fresh.length ? "<p>" + (made.length - fresh.length) + " students were already in the class; their rows were added to them.</p>" : "") +
      "<h4>What was imported</h4>" + li([counts("attempts", "Attempts, skips and hints"), counts("events", "Level changes, button uses and placement records"),
        counts("progress", "Units of progress") + " (a unit a student already has is never overwritten)", counts("passed", "Passed tasks")]) +
      "<h4>Rebuilt from the file</h4>" + li(BackendImport.REBUILT) +
      "<h4>Not rebuilt (an export doesn't have them)</h4>" + li(BackendImport.NOT_REBUILT.concat(
        report.passedWithoutFingerprint ? [report.passedWithoutFingerprint + " passed template variants from an older export have no fingerprint, so a similar variant may be set again"] : [],
        report.noLevel ? [report.noLevel + " units had no level in the file and were left for the student to start"] : []));
    if (fresh.length) $("imp-copy").addEventListener("click", () => copy(fresh.map((s) => s.nickname + "\t" + s.code + "\t" + s.pin).join("\n"), "imp-status"));
  }

  // ---------- Student actions (the Student logins table and the student's own page) ----------
  // Each returns { error } (a message) or what it did.
  async function resetPin(studentId) {
    const s = students.find((x) => x.id === studentId);
    const r = await teacherApi("reset_pin", { student_id: studentId });
    if (r.status !== 200) return { error: r.body.error || "Couldn't reset the PIN." };
    await loadClassData();
    return { pin: r.body.pin, nickname: s ? s.nickname : "" };
  }

  async function removeStudent(studentId) {
    const r = await sb.from("students").delete().eq("id", studentId);
    if (r.error) return { error: "Couldn't delete the student." };
    await loadClassData();
    return {};
  }

  // teacher-api rename_student checks the nickname rules, the word filter and the class's other nicknames.
  async function renameStudent(studentId, nickname) {
    if (!nickname) return { error: "Please type a nickname." };
    const r = await teacherApi("rename_student", { student_id: studentId, nickname });
    // A server without rename_student answers an unknown action with its general "Something went wrong" (no problem field).
    if (r.status === 400 && !r.body.problem && /Something went wrong/.test(r.body.error || ""))
      return { error: "Renaming needs the newest version of the server (teacher-api). Please try again once it has been updated." };
    if (r.status !== 200) return { error: r.body.error || "Couldn't rename the student." };
    await loadClassData();
    return { nickname: r.body.nickname };
  }

  // The current password is checked by signing in with it again, so a computer left signed in can't be used to change it.
  async function changePassword(currentPassword, newPassword) {
    if (!user) return { error: "Please sign in again." };
    const check = await sb.auth.signInWithPassword({ email: user.email, password: currentPassword });
    if (check.error) return { error: "Your current password isn't right." };
    const r = await sb.auth.updateUser({ password: newPassword });
    if (r.error) return { error: "Couldn't change the password (" + (r.error.message || r.error.code) + ")." };
    return {};
  }

  // Every class of this teacher, with just what the secured score needs: its students, which units they have
  // started, and their attempts (row-level security: only the teacher's own classes).
  async function compareClasses() {
    try {
      const out = [];
      for (const c of classes) {
        const inClass = (table, columns) => () => sb.from(table).select(columns + ", students!inner(class_id)").eq("students.class_id", c.id).order("id");
        const [st, progress, attempts] = await Promise.all([
          all(() => sb.from("students").select("id, nickname").eq("class_id", c.id).order("id")),
          all(() => sb.from("progress").select("student_id, unit, students!inner(class_id)").eq("students.class_id", c.id).order("student_id").order("unit")),
          all(inClass("attempts", "id, student_id, record_type, timestamp, unit, task_id, phase, task_level, result, hints_used")),
        ]);
        const data = { students: {}, progress: {}, attempts: [], levelLog: [] };
        for (const s of st) { data.students[s.id] = { name: s.nickname }; data.progress[s.id] = { units: {} }; }
        for (const p of progress) if (data.progress[p.student_id]) data.progress[p.student_id].units[p.unit] = { level: null };
        data.attempts = attempts.map((a) => ({ studentId: a.student_id, kind: a.record_type, at: a.timestamp, unit: a.unit, taskId: a.task_id,
          phase: a.phase, taskLevel: a.task_level, result: a.result, hints: a.hints_used }));
        out.push({ id: c.id, name: c.name, stage: c.stage, data });
      }
      return { classes: out };
    } catch (e) {
      return { error: "Couldn't load your classes to compare them. Please try again." };
    }
  }

  // The leaderboards, worked out on the server (teacher-api leaderboards and leaderboards_all, with the points rule in
  // secured.js). Each returns { boards: { overall, improving } } or { error } (a message).
  // A server without these actions answers with its general "Something went wrong" (no problem field).
  const OLD_SERVER = "The leaderboards need the newest version of the server (teacher-api). Please try again once it has been updated.";
  async function boardsCall(action, body) {
    const r = await teacherApi(action, body);
    if (r.status === 400 && /Something went wrong/.test(r.body.error || "")) return { error: OLD_SERVER };
    if (r.status !== 200) return { error: r.body.error || "Couldn't load the leaderboards. Please try again." };
    return r.body;
  }
  // Certificates (teacher-api certificates_for_class and certificate_for_student, migration 0017): the server works out
  // what each student has earned, saves new ones, and returns { class_name, certificates: [{ student_name,
  // class_name, block_name, earned_on }] }, or here { error }.
  const OLD_SERVER_CERTS = "Certificates need the newest version of the server. They will appear once it has been updated.";
  async function certificatesCall(action, body) {
    const r = await teacherApi(action, body);
    if (r.status === 400 && /Something went wrong/.test(r.body.error || "")) return { error: OLD_SERVER_CERTS };
    if (r.status !== 200) return { error: r.body.error || "Couldn't load the certificates. Please try again." };
    return r.body;
  }
  const certificatesForClass = (classId) => certificatesCall("certificates_for_class", { class_id: classId });
  const certificatesForStudent = (studentId) => certificatesCall("certificate_for_student", { student_id: studentId });

  // The Progress summary on the student page (teacher-api student_progress_summary, prompt 25): the four figures
  // { first_passes_this_week, average_first_passes_per_week, average_homework_completion, last_active }, or { error }.
  async function progressSummary(studentId) {
    const r = await teacherApi("student_progress_summary", { student_id: studentId });
    if (r.status === 400 && /Something went wrong/.test(r.body.error || "")) return { error: "The progress summary needs the newest version of the server. It will appear once the server has been updated." };
    if (r.status !== 200) return { error: r.body.error || "Couldn't load the progress summary. Please try again." };
    return r.body;
  }

  // Homework (teacher-api list_homework, create_homework, delete_homework and homework_report, migration 0018): the
  // server works out every student's "x of y done" with the site's rule (homework.js). Each returns the reply's body,
  // or { error, problem } (a message, and for create_homework which field needs fixing).
  const OLD_SERVER_HOMEWORK = "Homework needs the newest version of the server. It will work once the server has been updated.";
  async function homeworkCall(action, body) {
    const r = await teacherApi(action, body);
    if (r.status === 400 && /Something went wrong/.test(r.body.error || "")) return { error: OLD_SERVER_HOMEWORK };
    if (r.status === 500 && /homework/i.test(r.body.error || "")) return { error: OLD_SERVER_HOMEWORK };
    if (r.status !== 200) return { error: r.body.error || "Couldn't load the homework. Please try again.", problem: r.body.problem || null };
    return r.body;
  }
  const listHomework = (classId) => homeworkCall("list_homework", { class_id: classId });
  const createHomework = (classId, form) => homeworkCall("create_homework", { class_id: classId, task_count: form.task_count, due_on: form.due_on, units: form.units });
  const deleteHomework = (homeworkId) => homeworkCall("delete_homework", { homework_id: homeworkId });
  const homeworkReport = (homeworkId) => homeworkCall("homework_report", { homework_id: homeworkId });

  // Large paste flags for the Students page (teacher-api paste_flags_for_class, migrations 0018 and 0019): each
  // student's flags per unit, with their details (paste-details.js). -> the reply's body, or { error }.
  const OLD_SERVER_PASTE = "Paste flags need the newest version of the server. They will show once it has been updated.";
  async function pasteFlagsForClass(classId) {
    const r = await teacherApi("paste_flags_for_class", { class_id: classId });
    if (r.status === 400 && /Something went wrong/.test(r.body.error || "")) return { error: OLD_SERVER_PASTE };
    if (r.status !== 200) return { error: r.body.error || "Couldn't load the paste flags. Please try again." };
    return r.body;
  }

  // "Needs review" (teacher-api review_candidates_for_class): the class's failed checks in the last 30 days on these
  // tasks, which the Misconceptions page matches with the review rules. -> the reply's body, or { error }.
  const OLD_SERVER_REVIEW = "The Needs review list needs the newest version of the server. It will show once the server has been updated.";
  async function reviewCandidates(classId, taskIds) {
    const r = await teacherApi("review_candidates_for_class", { class_id: classId, task_ids: taskIds });
    if (r.status === 400 && /Something went wrong/.test(r.body.error || "")) return { error: OLD_SERVER_REVIEW };
    if (r.status !== 200) return { error: r.body.error || "Couldn't load the Needs review list. Please try again." };
    return r.body;
  }

  // Exam Mode (teacher-api set_exam_mode, exam_overview and exam_student_detail, migration 0021; exam_reports and
  // exam_report_done, migration 0023; exam-server.js on the server). Each returns the reply's body, or { error, problem }.
  const OLD_SERVER_EXAM = "Exam Mode's class page needs the newest version of the server. It will work once the server has been updated.";
  async function examCall(action, body) {
    const r = await teacherApi(action, body);
    if (r.status === 400 && !r.body.problem && /Something went wrong/.test(r.body.error || "")) return { error: OLD_SERVER_EXAM };
    if (r.status !== 200) return { error: r.body.error || "Couldn't load Exam Mode. Please try again.", problem: r.body.problem || null };
    return r.body;
  }
  // on: true, false, or null (follow the stage). The class list keeps the new setting.
  async function setExamMode(classId, on) {
    const r = await examCall("set_exam_mode", { class_id: classId, on });
    if (!r.error) { const c = classes.find((x) => x.id === classId); if (c) c.exam_mode = r.setting; }
    return r;
  }
  const examOverview = (classId) => examCall("exam_overview", { class_id: classId });
  const examStudentDetail = (classId, studentId) => examCall("exam_student_detail", { class_id: classId, student_id: studentId });
  const examReports = (classId) => examCall("exam_reports", { class_id: classId });
  const examReportDone = (classId, reportId, done) => examCall("exam_report_done", { class_id: classId, report_id: reportId, done });

  const leaderboards = () => (current ? boardsCall("leaderboards", { class_id: current.id }) : Promise.resolve({ error: "Choose a class first." }));
  const leaderboardsAll = () => boardsCall("leaderboards_all", {});

  async function copy(text, statusId) {
    try { await navigator.clipboard.writeText(text); say(statusId, "Copied."); }
    catch (e) { say(statusId, "Couldn't copy. Select the table and copy it instead.", true); }
  }

  // ---------- For teacher.js ----------
  self.TeacherBackend = {
    enabled: true,
    // Shows sign-in or the teacher's classes; calls handler(data) each time a class's data is loaded, and changed()
    // when the classes change without data to show (no class yet).
    async start(handler, changed) {
      onData = handler;
      onChange = changed || (() => {});
      $("local-notice").hidden = true;
      $("teacher-main").hidden = true;
      try { sb = (await loadSupabase()).createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY); }
      catch (e) { $("tb-auth").hidden = false; return say("tb-auth-status", e.message, true); }
      wireAuth();
      wireClasses();
      wireTeachers();
      const { data } = await sb.auth.getSession();
      if (data.session) await afterSignIn(); else showAuth();
    },
    reload: loadClassData,
    async resetPlacement(studentId, unit) {
      const r = await teacherApi("reset_placement", { student_id: studentId, unit });
      if (r.status === 200 && r.body.reset) await loadClassData();
      return r;
    },
    api: teacherApi,
    // Class assignments, straight to the table (row-level security: only this teacher's classes).
    // a = { id?, title, description, task_ids, status }. Returns { error } (a message) or {}.
    async saveAssignment(a) {
      if (!current) return { error: "Choose a class first." };
      const fields = { title: a.title, description: a.description || "", task_ids: a.task_ids, status: a.status || "open" };
      const r = a.id ? await sb.from("assignments").update(fields).eq("id", a.id)
        : await sb.from("assignments").insert(Object.assign({ class_id: current.id }, fields));
      if (r.error) return { error: "Couldn't save the assignment (" + (r.error.message || r.error.code) + "). Please try again." };
      await loadClassData();
      return {};
    },
    async setAssignmentStatus(id, status) {
      const r = await sb.from("assignments").update({ status }).eq("id", id);
      if (r.error) return { error: "Couldn't change the assignment. Please try again." };
      await loadClassData();
      return {};
    },
    // Deletes the assignment row only (row-level security: only this teacher's classes, migration 0005). Students stop
    // seeing it; their attempts on it are kept (attempts.assignment_id is set to null), and no task or progress changes.
    async deleteAssignment(id) {
      const r = await sb.from("assignments").delete().eq("id", id).select("id");
      if (r.error) return { error: "Couldn't delete the assignment (" + (r.error.message || r.error.code) + "). Please try again." };
      if (!r.data || !r.data.length) return { error: "Couldn't delete the assignment: it may already have been deleted. Please reload." };
      await loadClassData();
      return {};
    },
    currentClass: () => current,
    // Whether the signed-in teacher made the chosen class (false: it was shared with them).
    ownsCurrentClass: () => !!(current && current.owned),
    // Every class this teacher is on (own and shared), and their name for "Issued by" on certificates.
    allClasses: () => classes.map((c) => ({ id: c.id, name: c.name })),
    // The class code cards on the Classes page (prompt 26): every class the teacher is on, with its stage and code.
    classCards: () => classes.map((c) => ({ id: c.id, name: c.name, stage: c.stage, class_code: c.class_code })),
    teacherName: () => myName,
    certificatesForClass, certificatesForStudent, progressSummary,
    listHomework, createHomework, deleteHomework, homeworkReport, pasteFlagsForClass, reviewCandidates,
    setExamMode, examOverview, examStudentDetail, examReports, examReportDone,
    copy, resetPin, removeStudent, renameStudent, changePassword, compareClasses, leaderboards, leaderboardsAll,
  };
})();
