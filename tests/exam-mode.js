// Exam Mode gate (prompt EM1; EM4 made it the gate for every pack): node tests/exam-mode.js
// Checks exam-mode.json (built from exam-packs/ by tools/build-exam-mode.js), runs exam_marker.py with local Python
// (through harness.py, the runner the browser loads into Pyodide) on every model answer, test answer and extra check,
// and the Exam Mode page's own logic (exam.js). For every pack:
//   - the data's shape: its kind and status, every rung's variants (A, B and C for rungs 1-4) and the rung 5 pool (3-4
//     questions), each variant's activity for its rung, every mark point's rule (and its named mistakes) known;
//   - agreement: per question, the marker agrees with the examiner on at least 95% of mark points (decision 5), and on
//     every full-marks answer exactly; every disagreement is printed. C1's original questions stay at 148/148;
//   - every model answer, in every variant, scores full marks and passes every test;
//   - every Fix rung: its corrected code passes its tests (and the code as given, each fix alone, and each wrong fix
//     don't); every Complete rung's Python answers, every Read the ERL item's answer, every skeleton and every rung 4
//     step work;
//   - every named mistake for a block (the brief's, in the pack's mistakes) is used at least once in the pack, and has a
//     rung 5 test answer.
// Then the marker's general rules (EM4), each with passing and failing answers, and the page's logic.
"use strict";
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const data = JSON.parse(fs.readFileSync(path.join(ROOT, "exam-mode.json"), "utf8"));
const Exam = require(path.join(ROOT, "exam.js"));
const AGREEMENT_NEEDED = 0.95; // decision 5
const C1_ORIGINAL = ["C1-R1", "C1-Q0", "C1-R3", "C1-R4", "C1-Q1", "C1-Q2"]; // C1 before EM4 (now variant A and two full questions): 148 mark points

let failures = 0, checks = 0;
let pendingChecks = 1; // the end of the file, plus one for each async block still running (see finish)
function check(ok, message) {
  checks++;
  if (!ok) { failures++; console.log("  FAIL " + message); }
  return ok;
}

// ---------- Python: the marker itself ----------
// jobs = [{ code, question, check?, runTests? }]: check given = one check (check_step), runTests = the named tests run
// as the marker runs them (run_tests, with ok), else the whole question (mark_answer).
function runMarker(jobs) {
  const driver = [
    "import sys, json",
    "sys.path.insert(0, " + JSON.stringify(ROOT) + ")",
    "import exam_marker",
    "jobs = json.loads(sys.stdin.read())",
    "out = []",
    "for j in jobs:",
    "    if j.get('check') is not None: out.append(exam_marker.check_step(j['code'], j['question'], j['check']))",
    "    elif j.get('runTests'): out.append(exam_marker.run_tests(j['code'], j['question'], j['runTests']))",
    "    else: out.append(exam_marker.mark_answer(j['code'], j['question']))",
    "print(json.dumps(out))",
  ].join("\n");
  const res = spawnSync(process.env.PYTHON || "python", ["-c", driver], {
    input: JSON.stringify(jobs), encoding: "utf8", timeout: 900000, maxBuffer: 256 * 1024 * 1024,
    env: Object.assign({}, process.env, { PYTHONIOENCODING: "utf-8", PYTHONDONTWRITEBYTECODE: "1" }),
  });
  if (res.error || res.status !== 0) { console.error("Could not run Python:", res.error || res.stderr); process.exit(2); }
  return JSON.parse(res.stdout);
}

// ---------- 0. The pack files build exam-mode.json ----------
console.log("exam-packs/ -> exam-mode.json");
{
  const built = require(path.join(ROOT, "tools", "build-exam-mode.js")).build();
  check(built === fs.readFileSync(path.join(ROOT, "exam-mode.json"), "utf8"), "exam-mode.json is what exam-packs/ builds (run node tools/build-exam-mode.js)");

  // Cache-busting: exam.js carries the built file's version, and every page fetches exam-mode.json?v=<version>.
  const B = require(path.join(ROOT, "tools", "build-exam-mode.js"));
  const EMv = require(path.join(ROOT, "exam.js"));
  const version = B.versionOf(fs.readFileSync(path.join(ROOT, "exam-mode.json"), "utf8"));
  check(/^[0-9a-f]{10}$/.test(version) && EMv.DATA_VERSION === version && EMv.DATA_URL === "exam-mode.json?v=" + version,
    "cache-busting: exam.js DATA_VERSION is exam-mode.json's version (" + version + ") and DATA_URL is exam-mode.json?v=<it> (run node tools/build-exam-mode.js)");
  check(B.versionOf(built + " ") !== version && B.withVersion('  const DATA_VERSION = "abc";', version) === '  const DATA_VERSION = "' + version + '";',
    "cache-busting: a changed exam-mode.json gets a new version, and the build writes it into exam.js's DATA_VERSION line");
  const src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
  const bare = ["exam.js", "home.js", "app.js", "teacher.js", "worker.js", "teacher-data.js", "homework.js"].filter((f) => /["'`]exam-mode\.json["'`?]/.test(src(f).replace(/\/\/.*$/gm, "").replace(/throw new Error\("exam-mode\.json"\)/g, "").replace(/const DATA_URL = "exam-mode\.json\?v=" \+ DATA_VERSION;/, "")));
  const NC = ', \\{ cache: "no-cache" \\}\\)';
  check(!bare.length && new RegExp("fetch\\(X\\.DATA_URL" + NC).test(src("exam.js")) && new RegExp("fetch\\(X\\.DATA_URL" + NC).test(src("home.js")) &&
    new RegExp("loadJson\\(self\\.ExamMode\\.DATA_URL" + NC).test(src("app.js")) && /const loadJson = \(file, opts\) => fetch\(file, opts\)/.test(src("app.js")) &&
    new RegExp("fetch\\(EX\\.DATA_URL" + NC).test(src("teacher.js")) && !/exam-mode/.test(src("worker.js")),
    "cache-busting: exam.html, the home page, the assignment page and the teacher view all fetch exam.js DATA_URL with cache: \"no-cache\" (checked with the server each time), and nothing fetches exam-mode.json without the version (the worker doesn't load it)" + (bare.length ? " — bare in " + bare.join(", ") : ""));
  const loads = ["exam.js", "home.js", "app.js", "teacher.js"].map((f) => src(f).replace(/\/\/.*$/gm, "")).join("\n").match(/(fetch|loadJson)\((X|EX|self\.ExamMode)\.DATA_URL[^)]*\)/g) || [];
  check(loads.length === 4 && loads.every((m) => /, \{ cache: "no-cache" \}\)$/.test(m)), "cache-busting: all 4 loads of exam-mode.json use cache: \"no-cache\" " + JSON.stringify(loads));
}

// ---------- 1. The data ----------
console.log("exam-mode.json");
const blockIds = new Set(data.blocks.map((b) => b.id));
check(data.blocks.length === 17 && blockIds.size === 17, "17 blocks with different ids");
check(data.teachingOrder.length === 17 && data.teachingOrder.every((b) => blockIds.has(b)) && new Set(data.teachingOrder).size === 17,
  "teachingOrder lists every block once");
for (const b of data.blocks) {
  check(b.name && b.cue && Array.isArray(b.cuePhrases) && b.cuePhrases.length && Array.isArray(b.mistakes) && Array.isArray(b.pnl),
    b.id + ": name, cue, cue phrases, mistakes and pnl");
}
// EM1c (decision 23): every block's student-facing wording, plain job first, exactly as approved.
const approved = JSON.parse(fs.readFileSync(path.join(ROOT, "docs", "exammode", "exam-mode-block-display.json"), "utf8")).blocks;
for (const b of data.blocks) {
  const d = b.display || {};
  check(typeof d.title === "string" && d.title.trim() && Array.isArray(d.questionExamples) && d.questionExamples.length >= 1 && d.questionExamples.every((x) => typeof x === "string" && x.trim()) &&
    [d.python, d.erl, d.examTerm, d.commonMistake].every((x) => typeof x === "string" && x.trim()),
    b.id + ": a display object with a title, at least one example, Python, ERL, an exam term and a common mistake");
  check(JSON.stringify(d) === JSON.stringify(approved[b.id]), b.id + ": the display wording is the approved wording, unchanged");
}
check(Object.keys(approved).length === data.blocks.length, "the approved wording covers exactly the 17 blocks");
// No student-facing title starts with "…" (or has one anywhere): block titles, pack titles as shown, question titles,
// the tutorial's titles and every rung name.
const shownPackTitle = (p) => (p.display && p.display.title) || p.title;
const titles = [...data.blocks.map((b) => b.display && b.display.title), ...data.packs.map(shownPackTitle), ...data.packs.flatMap((p) => p.questions.map((q) => q.title)),
  ...Exam.TUTORIAL.map((t) => t.title), ...Object.values(Exam.RUNG_NAMES), ...Object.values(Exam.RUNG_SETS).flat().map((r) => r.name)];
const ellipsis = titles.filter((t) => !t || /^\s*(…|\.\.\.)/.test(t) || /…/.test(t));
check(ellipsis.length === 0, "no student-facing title starts with \"…\" or contains one " + JSON.stringify(ellipsis));
check(new Set(data.packs.map((p) => p.id)).size === data.packs.length && new Set(data.packs.flatMap((p) => p.questions.map((q) => q.id))).size === data.packs.reduce((s, p) => s + p.questions.length, 0),
  "every pack and every question has its own id");

// The rules a check uses, nested ones (all, structure) too.
const rulesOf = (c) => [c.rule].concat((c.checks || []).flatMap(rulesOf), c.structure ? rulesOf(c.structure) : []);
const testsOf = (c) => (c.tests || []).concat((c.groups || []).flat(), (c.checks || []).flatMap(testsOf), c.structure ? testsOf(c.structure) : []);
const failIfOf = (c) => (c.failIf || []).concat((c.checks || []).flatMap(failIfOf), c.structure ? failIfOf(c.structure) : []);
const ACTIVITY_SHAPE = {
  decode: (a) => Array.isArray(a.bulletToCode) && Array.isArray(a.examiner),
  skeleton: (a) => a.type === "parsons" && Array.isArray(a.lines) && Array.isArray(a.distractors),
  fill: (a) => (a.type === "fill" || a.type === "complete") && typeof a.code === "string" && Array.isArray(a.gaps) && Array.isArray(a.tests),
  steps: (a) => Array.isArray(a.steps) && a.steps.length >= 1,
  read: (a) => typeof a.code === "string" && Array.isArray(a.items),
  fix: (a) => typeof a.code === "string" && Array.isArray(a.errors) && a.errors.length >= 1 && Array.isArray(a.tests),
};

const questions = [];
const packOfQ = {};
for (const pack of data.packs) {
  check(["block", "combination"].includes(pack.kind) && ["draft", "live"].includes(pack.status), pack.id + ": kind is block or combination, status draft or live (" + pack.kind + ", " + pack.status + ")");
  check(pack.blocks.every((b) => blockIds.has(b)), pack.id + ": every block id used exists");
  const R = Exam.rungsOf(pack);
  check(R.length === 5 && R.map((r) => r.n).join() === "1,2,3,4,5", pack.id + ": five rungs for its kind (" + R.map((r) => r.name).join(", ") + ")");
  // Decision 32: rungs 1-4 hold three variants, A, B and C; rung 5 a pool of 3-4 questions. Each variant set somewhere
  // different (decision 21: a context once per pack).
  for (let n = 1; n <= 4; n++) {
    const vs = Exam.questionsAt(pack, n);
    check(vs.map((q) => q.variant).join() === "A,B,C", pack.id + " rung " + n + ": variants A, B and C (" + vs.map((q) => q.id + " " + q.variant).join(", ") + ")");
    for (const q of vs) check(q.activity && ACTIVITY_SHAPE[R[n - 1].ui](q.activity), q.id + ": its activity is a " + R[n - 1].name + " (" + R[n - 1].ui + ")");
  }
  const pool = Exam.fullQuestionsOf(pack);
  check(pool.length >= 2 && pool.length <= 4 && pool.every((q) => q.context === "exam" && !q.activity), pack.id + " rung 5: a pool of full exam-style questions (" + pool.length + ")");
  if (pack.kind === "block") check(pool.length >= 3, pack.id + " rung 5: a pool of 3-4 questions (decision 32)");
  check(pack.questions.every((q) => q.rung >= 1 && q.rung <= 5), pack.id + ": every question has its rung");
  check(new Set(pack.questions.map((q) => q.title)).size === pack.questions.length && new Set(pack.questions.map((q) => q.stem)).size === pack.questions.length,
    pack.id + ": every question has its own context (title and stem)");
  for (const q of pack.questions) { questions.push(q); packOfQ[q.id] = pack; }

  // Rung 1 (Decode / Spot it), every variant.
  for (const q1 of Exam.questionsAt(pack, 1)) {
    const d = q1.activity;
    check(d.bulletToCode.length === q1.bullets.length, q1.id + " rung 1: one bullet-to-code item per bullet");
    if (pack.kind === "block") check(d.bulletToCode.length === 3 && d.examiner.length === 2, q1.id + " Spot it: 3 bullets and 2 examiner pairs (decision 32)");
    for (const [i, item] of d.bulletToCode.entries()) {
      check(item.options.length >= 3 && item.options.length <= 4 && item.options.filter((o) => o.right).length === 1 &&
        item.options.every((o) => o.right || o.why) && new Set(item.options.map((o) => o.code)).size === item.options.length,
        q1.id + " bullet " + (i + 1) + ": 3-4 different lines, one right, every wrong one with a reason");
      check(q1.markPoints.some((m) => m.id === item.point), q1.id + " bullet " + (i + 1) + ": its mark point exists");
      check(item.options.every((o) => !o.code.includes("\n") || typeof o.erl === "string"), q1.id + " bullet " + (i + 1) + ": a several-line option has its own ERL");
      // Decision 34: in the ERL view (the default) no two options may look the same (B3-R1B's int() option did).
      const shownErl = item.options.map((o) => o.erl || (o.code.includes("\n") ? Exam.toErl(o.code, Exam.erlOpts(q1)) : Exam.toErlLine(o.code, Exam.erlOpts(q1))));
      check(new Set(shownErl).size === shownErl.length, q1.id + " bullet " + (i + 1) + ": every option looks different in ERL too " + JSON.stringify(shownErl));
    }
    for (const [i, pair] of d.examiner.entries()) {
      const A = q1.testAnswers.find((a) => a.id === pair.a), B = q1.testAnswers.find((a) => a.id === pair.b);
      check(A && B && ["a", "b"].includes(pair.right) && pair.reasons.filter((x) => x.right).length === 1 && pair.reasons.length >= 3,
        q1.id + " examiner pair " + (i + 1) + ": two of the question's test answers, a right one and one right reason of 3 or more");
      const good = pair.right === "a" ? A : B, bad = pair.right === "a" ? B : A;
      check(good && bad && good.expected[pair.point] === 1 && bad.expected[pair.point] === 0,
        q1.id + " examiner pair " + (i + 1) + ": the examiner's marks agree (the right answer earns " + pair.point + ", the other doesn't)");
    }
    const points = d.bulletToCode.map((it) => it.point);
    check(new Set(points).size === points.length && d.examiner.every((pair) => points.includes(pair.point)) && q1.bullets.length === points.length,
      q1.id + " rung 1: every mark point named in the feedback has exactly one bullet of its own question");
  }
  for (const q2 of Exam.questionsAt(pack, 2)) {
    if (pack.kind === "combination") check(q2.activity.lines.length >= 3 && q2.activity.distractors.every((d) => d.line && d.why), q2.id + " skeleton: lines and distractors with a reason");
    else {
      const items = q2.activity.items;
      check(items.length === 3 && items.filter((x) => x.type === "choice").length === 2 && items.filter((x) => x.type === "typed").length === 1,
        q2.id + " Read the ERL: 2 multiple choice and 1 typed (decision 32)");
      check(items.every((x) => x.prompt && (x.type === "typed" ? x.accept && x.accept.length && x.why && x.inputs
        : x.options.length >= 3 && x.options.filter((o) => o.right).length === 1 && x.options.every((o) => o.right || o.why))),
        q2.id + " Read the ERL: every item has its prompt; choices one right option and a reason for each wrong one; the typed item its inputs, accepted answers and why");
    }
  }
  for (const q3 of Exam.questionsAt(pack, 3)) {
    const f = q3.activity;
    const gaps = f.code.split("____").length - 1;
    check(gaps === f.gaps.length && f.gaps.every((g) => (g.accept && g.accept.length) || g.acceptPattern), q3.id + " rung 3: one accept rule per gap");
    check(f.tests.every((t) => q3.tests.some((x) => x.id === t)), q3.id + " rung 3: its tests are the question's");
    if (pack.kind === "block") check(f.type === "complete" && gaps >= 3 && gaps <= 5 && f.gaps.every((g) => g.why), q3.id + " Complete: 3-5 gaps, each with a feedback line (decision 32)");
  }
  for (const q4 of Exam.questionsAt(pack, 4)) {
    if (pack.kind === "combination") check(q4.activity.steps.every((s) => rulesOf(s.check).every((r) => Exam.RULES.includes(r)) && testsOf(s.check).every((t) => q4.tests.some((x) => x.id === t))),
      q4.id + " steps: every step's rule and test exists");
    else {
      const a = q4.activity;
      check(a.errors.length === (q4.variant === "C" ? 2 : 1) && q4.marks === 2 * a.errors.length, q4.id + " Fix: " + (q4.variant === "C" ? "two errors" : "one error") + ", a mark each for the line and the correction");
      check(a.errors.every((e) => Number.isInteger(e.line) && e.fix.length && e.why) && a.tests.every((t) => q4.tests.some((x) => x.id === t)), q4.id + " Fix: every error has its line, its correction and why; its tests exist");
      check(Exam.fixedCode(a).trim() === q4.modelPython.trim(), q4.id + " Fix: putting every correction in gives the model program");
    }
  }
  // Rung 5 (decision 32 and the content plan): at least 5 test answers, one with full marks and one blank or near-blank.
  // For the questions written from EM4 on: C1's approved questions keep their approved test answers (148 mark points).
  for (const q of pool.filter((x) => !C1_ORIGINAL.includes(x.id))) {
    check(q.testAnswers.length >= 5 && q.testAnswers.some((a) => a.total === q.marks) && q.testAnswers.some((a) => a.total <= 1), q.id + ": at least 5 test answers, with a full-marks one and a blank or near-blank one");
  }
  // Every named mistake for a block pack's block (the brief's list, in pack.mistakes) is used somewhere in the pack and
  // has a rung 5 test answer. Batch 5: a combination pack that lists its mistakes (C2 on) is checked the same way.
  if (pack.kind === "block" || (pack.kind === "combination" && pack.mistakes)) {
    const tags = [];
    for (const q of pack.questions) {
      const a = q.activity || {};
      (a.bulletToCode || []).forEach((it) => it.options.forEach((o) => o.mistake && tags.push([o.mistake, "rung 1"])));
      (a.examiner || []).forEach((p) => p.mistake && tags.push([p.mistake, "rung 1"]));
      (a.items || []).forEach((it) => (it.options || []).forEach((o) => o.mistake && tags.push([o.mistake, "rung 2"])));
      (a.gaps || []).forEach((g) => { if (g.mistake) tags.push([g.mistake, "rung 3"]); (g.wrong || []).forEach((w) => w.mistake && tags.push([w.mistake, "rung 3"])); });
      (a.errors || []).forEach((e) => e.mistake && tags.push([e.mistake, "rung 4"]));
      (q.testAnswers || []).forEach((t) => t.mistake && tags.push([t.mistake, q.rung === 5 ? "rung 5" : "rung " + q.rung]));
    }
    const ids = (pack.mistakes || []).map((m) => m.id);
    check(ids.length >= 3 && tags.every(([m]) => ids.includes(m)), pack.id + ": its named mistakes (the brief's), and every mistake tag is one of them");
    for (const id of ids) {
      const where = [...new Set(tags.filter(([m]) => m === id).map(([, w]) => w))];
      check(where.length >= 1 && where.includes("rung 5"), pack.id + ": the named mistake " + id + " is used (" + where.join(", ") + ") and has a rung 5 test answer");
    }
  }
}

// Every question with mark points: its marks, rules, tests and test answers.
for (const q of questions.filter((x) => x.markPoints)) {
  const ids = q.markPoints.map((m) => m.id);
  check(q.blocks.every((b) => blockIds.has(b)) && q.markPoints.every((m) => blockIds.has(m.block)), q.id + ": every block id used exists");
  check(q.markPoints.length === q.marks, q.id + ": " + q.marks + " marks, one mark point each");
  check(q.markPoints.every((m) => rulesOf(m.check).every((r) => Exam.RULES.includes(r))), q.id + ": every mark point's rule exists");
  check(q.markPoints.every((m) => testsOf(m.check).every((t) => q.tests.some((x) => x.id === t))), q.id + ": every test a mark point names exists");
  check(q.markPoints.every((m) => !m.dependsOn || ids.includes(m.dependsOn)) && q.markPoints.every((m) => (m.followThroughOn || []).every((p) => ids.includes(p))),
    q.id + ": dependsOn and followThroughOn name its own mark points");
  check(!q.penaliseOnceOn || ids.includes(q.penaliseOnceOn), q.id + ": penaliseOnceOn is one of its mark points");
  check(q.tests.every((t) => !(t.inputs || []).length || (Array.isArray(t.spare) && t.spare.length)), q.id + ": every test with inputs has spare inputs after them");
  check(q.markPoints.every((m) => (!m.misconceptions || Object.entries(m.misconceptions).every(([k, v]) => Exam.MARKER_MISTAKES.includes(k) && v)) &&
    failIfOf(m.check).every((k) => Exam.MARKER_MISTAKES.includes(k))), q.id + ": every named mistake (misconceptions, failIf) is one the marker knows, with a feedback line");
  for (const a of q.testAnswers) {
    const keys = Object.keys(a.expected);
    check(keys.length === ids.length && ids.every((k) => k in a.expected), q.id + " " + a.id + ": expected has exactly the question's mark points");
    check(keys.reduce((s, k) => s + a.expected[k], 0) === a.total, q.id + " " + a.id + ": total is the sum of the expected marks");
  }
}

// ---------- 2. Marking ----------
const jobs = [];
for (const q of questions.filter((x) => x.markPoints)) {
  jobs.push({ kind: "model", q, code: q.modelPython, question: q });
  if (q.tests.length) jobs.push({ kind: "modelTests", q, code: q.modelPython, question: q, runTests: q.tests.map((t) => t.id) }); // B1's code-only questions have none
  for (const a of q.testAnswers) jobs.push({ kind: "answer", q, a, code: a.code, question: q });
  for (const x of q.extraChecks || []) jobs.push({ kind: "extra", q, x, code: x.code, question: q });
}
// Block rungs: Complete's Python answers (each accepted one, the others at their first), Fix's corrections, Read's
// items, and each combination skeleton, run as the marker runs a test.
const qFor = (q, tests) => Object.assign({}, q, { tests });
for (const q of questions.filter((x) => x.activity)) {
  const a = q.activity;
  if (a.type === "complete") {
    const first = a.gaps.map((g) => g.accept[0]);
    a.gaps.forEach((g, i) => g.accept.forEach((alt) => {
      const ans = first.slice(); ans[i] = alt;
      jobs.push({ kind: "complete", q, what: "gap " + (i + 1) + " = " + alt, code: Exam.fillCode(a, ans), question: q, runTests: a.tests });
    }));
  }
  if (a.errors) {
    jobs.push({ kind: "fix", q, want: true, what: "with every correction", code: Exam.fixedCode(a), question: q, runTests: a.tests });
    jobs.push({ kind: "fix", q, want: false, what: "as given (with its errors)", code: a.code, question: q, runTests: a.tests });
    if (a.errors.length > 1) a.errors.forEach((e) => jobs.push({ kind: "fix", q, want: false, what: "with only line " + e.line + " corrected", code: Exam.withLine(a.code, e.line, e.fix[0]), question: q, runTests: a.tests }));
    for (const w of a.wrongFixes || []) {
      const code = a.errors.reduce((c, e) => (e.line === w.line ? c : Exam.withLine(c, e.line, e.fix[0])), Exam.withLine(a.code, w.line, w.code));
      jobs.push({ kind: "fix", q, want: false, what: "wrong correction " + JSON.stringify(w.code), code, question: q, runTests: a.tests });
    }
    a.errors.forEach((e) => e.fix.forEach((alt) => jobs.push({ kind: "fix", q, want: true, what: "correction " + JSON.stringify(alt),
      code: a.errors.reduce((c, x) => (x.line === e.line ? c : Exam.withLine(c, x.line, x.fix[0])), Exam.withLine(a.code, e.line, alt)), question: q, runTests: a.tests })));
  }
  if (a.items) {
    a.items.forEach((it, i) => {
      if (it.type === "typed") jobs.push({ kind: "read", q, it, i, inputs: it.inputs, code: a.code, question: qFor(q, [{ id: "r", inputs: it.inputs }]), runTests: ["r"] });
      else if (it.verify && it.verify.optionsAreInputs) it.options.forEach((o) => jobs.push({ kind: "readOption", q, it, i, o, code: a.code, question: qFor(q, [{ id: "r", inputs: [o.text] }]), runTests: ["r"] }));
      else if (it.verify && it.verify.output) jobs.push({ kind: "readOutput", q, it, i, code: a.code, question: qFor(q, [{ id: "r", inputs: it.inputs }]), runTests: ["r"] });
    });
  }
  if (a.type === "parsons") jobs.push({ kind: "skeleton", q, code: a.lines.join("\n"), question: q, runTests: ["t1", "t2"].filter((t) => q.tests.some((x) => x.id === t)) });
}
const results = runMarker(jobs.map((j) => ({ code: j.code, question: j.question, runTests: j.runTests })));

console.log("Model answers, in every variant");
jobs.forEach((j, i) => {
  if (j.kind === "model") check(results[i].total === j.q.marks && results[i].notes.length === 0, j.q.id + ": the model answer scores " + results[i].total + "/" + j.q.marks + " with no notes");
  if (j.kind === "modelTests") {
    const bad = Object.entries(results[i]).filter(([, r]) => !r.ok).map(([id]) => id);
    check(!bad.length, j.q.id + ": the model answer passes every test" + (bad.length ? " (fails " + bad.join(", ") + ")" : ""));
  }
});

console.log("Agreement with the examiner's marks (decision 5: at least " + AGREEMENT_NEEDED * 100 + "% of mark points per question, every full-marks answer exactly)");
const tally = {};
for (const q of questions.filter((x) => x.markPoints)) {
  let agree = 0, points = 0;
  jobs.forEach((j, i) => {
    if (j.kind !== "answer" || j.q !== q) return;
    const got = Object.fromEntries(results[i].points.map((p) => [p.id, p]));
    let all = true;
    for (const [id, expected] of Object.entries(j.a.expected)) {
      points++;
      const p = got[id];
      if (p && p.awarded === expected) agree++;
      else { all = false; console.log("  disagree: " + q.id + " " + j.a.id + " " + id + ": expected " + expected + ", got " + (p ? p.awarded : "nothing") + " (" + (p ? p.reason : "no point") + ")"); }
    }
    if (j.a.total === q.marks) check(all, q.id + " " + j.a.id + ": a full-marks answer is marked exactly");
  });
  const group = C1_ORIGINAL.includes(q.id) ? "C1 (before EM4)" : packOfQ[q.id].id === "C1" ? "C1 variants and Concert tickets" : packOfQ[q.id].id;
  tally[group] = tally[group] || [0, 0];
  tally[group][0] += agree; tally[group][1] += points;
  const pct = points ? agree / points : 1;
  console.log("  " + q.id + " " + q.title + ": " + agree + "/" + points + " mark points (" + (100 * pct).toFixed(1) + "%)");
  check(pct >= AGREEMENT_NEEDED, q.id + ": agreement " + (100 * pct).toFixed(1) + "% is below " + AGREEMENT_NEEDED * 100 + "%");
}
for (const [g, [a, n]] of Object.entries(tally)) console.log("  " + g + ": " + a + "/" + n + " (" + (100 * a / n).toFixed(1) + "%)");
check(tally["C1 (before EM4)"] && tally["C1 (before EM4)"].join("/") === "148/148", "C1's original questions: still 148/148 (" + (tally["C1 (before EM4)"] || []).join("/") + ")");
const allA = Object.values(tally).reduce((s, x) => s + x[0], 0), allN = Object.values(tally).reduce((s, x) => s + x[1], 0);
console.log("  Overall: " + allA + "/" + allN + " (" + (100 * allA / allN).toFixed(1) + "%)");
check(allA === allN, "the overall agreement is 100% (every disagreement is fixed, not only kept under 5%)");

console.log("2026 paper (decision 42)");
{
  const rulesAll = questions.flatMap((q) => (q.markPoints || []).flatMap((m) => rulesOf(m.check)));
  check(!rulesAll.includes("closes_file") && !data.packs.some((p) => (p.mistakes || []).some((m) => m.id === "not-closed")) && !/close/i.test(data.blocks.find((b) => b.id === "B15").display.commonMistake),
    "closing a file is never a mark point, a named mistake or a block's common mistake");
  const b15 = data.packs.find((p) => p.id === "B15");
  check(["B15-Q1", "B15-Q2"].every((id) => b15.questions.find((q) => q.id === id).marks === 3) && b15.questions.every((q) => !(q.activity && (q.activity.gaps || []).some((g) => g.accept.includes("close"))) && !(q.activity && (q.activity.errors || []).some((e) => /close/.test(e.fix[0])))),
    "B15: Save a score and Read the list are 3 marks; no Complete gap or Fix error is about closing");
  check(/"no-close": "You don't need to close the file to get the marks in the exam, but it is good practice\."/.test(fs.readFileSync(path.join(ROOT, "exam.js"), "utf8")) &&
    /"off-end": "In real Python this would crash with an index error\. In the exam this still earns the mark\."/.test(fs.readFileSync(path.join(ROOT, "exam.js"), "utf8")),
    "exam.js shows the close and off-by-one notes as worded");
  check(["B5-Q1", "B5-Q2", "B5-Q3", "B6-Q2", "C3-Q1", "C3-Q2", "C3-Q3", "C3-Q4"].every((id) => questions.find((q) => q.id === id).offByOne), "rung 5 array loops in B5, B6 and C3 accept one item too far or short");
}

console.log("Extra checks (sanity checks, not part of the 95% gate)");
jobs.forEach((j, i) => {
  if (j.kind !== "extra") return;
  const r = results[i];
  console.log("  " + j.q.id + " " + j.x.what + ": " + r.total + "/" + r.max + (r.notes.length ? " (" + r.notes.join(", ") + ")" : ""));
  check(r.total === j.x.total, j.q.id + " " + j.x.what + ": expected " + j.x.total + ", got " + r.total);
});

console.log("Block rungs: Complete, Fix, Read the ERL; combination skeletons");
jobs.forEach((j, i) => {
  const r = results[i];
  if (j.kind === "complete") check(Object.values(r).every((x) => x.ok), j.q.id + " Complete with " + j.what + ": the algorithm passes its tests");
  if (j.kind === "fix") check(Object.values(r).every((x) => x.ok) === j.want, j.q.id + " Fix " + j.what + ": " + (j.want ? "passes" : "fails") + " its tests");
  if (j.kind === "skeleton") check(Object.values(r).every((x) => x.ok), j.q.id + " skeleton: the lines in order pass t1 and t2");
  // The answer the item takes from the run: the whole output, its last line (lastLine) or a count of lines (countOf).
  const out = (x) => Exam.normTyped(j.it ? Exam.readShown(j.it, x.r.output) : x.r.output);
  if (j.kind === "read") check(!r.r.error && j.it.accept.some((a) => Exam.normTyped(a) === out(r)), j.q.id + " Read item " + (j.i + 1) + ": the program's output for " + JSON.stringify(j.inputs) + " gives an accepted answer (" + JSON.stringify(r.r.output) + (j.it.lastLine ? ", its last line" : j.it.countOf ? ", lines with " + JSON.stringify(j.it.countOf) : "") + ")");
  if (j.kind === "readOption") check((out(r) === Exam.normTyped(j.it.verify.output)) === !!j.o.right, j.q.id + " Read item " + (j.i + 1) + ": input " + j.o.text + (j.o.right ? " gives " : " doesn't give ") + j.it.verify.output);
  if (j.kind === "readOutput") check(out(r) === Exam.normTyped(j.it.options.find((o) => o.right).text), j.q.id + " Read item " + (j.i + 1) + ": the right option is the program's output (" + JSON.stringify(r.r.output) + ")");
});
// Read the ERL: the typed item is marked after trimming, ignoring case and runs of spaces.
{
  const act = questions.find((q) => q.id === "B3-R2A").activity;
  const right = act.items.map((it) => (it.type === "typed" ? it.accept[0] : it.options.find((o) => o.right).text));
  const typed = act.items.findIndex((it) => it.type === "typed");
  const withTyped = (v) => right.map((x, i) => (i === typed ? v : x));
  check(Exam.markRead(act, right).total === 3 && Exam.markRead(act, withTyped("  ok ")).total === 3 && Exam.markRead(act, withTyped("Ok")).total === 3,
    "Read the ERL: the right answers score 3/3; a typed answer with spaces round it or in another case is accepted");
  const wrong = Exam.markRead(act, withTyped("Charge or unplug"));
  check(wrong.total === 2 && wrong.points[typed].why && wrong.points[typed].answer === "OK" && Exam.markRead(act, act.items.map((it) => (it.type === "typed" ? "" : it.options.find((o) => !o.right).text))).total === 0,
    "Read the ERL: a wrong typed answer gets its reason and the right answer; wrong options and an empty typed answer score 0");
  const opt = Exam.markRead(act, act.items.map((it, i) => (i === 0 ? it.options.find((o) => !o.right).text : right[i]))).points[0];
  check(!opt.correct && opt.why && opt.answer === "20", "Read the ERL: a wrong option shows its own reason and the right option");
}
// Fix: a mark for the line and a mark for a correction that works, marked from what the programs do (passed).
{
  const A = questions.find((q) => q.id === "B3-R4A").activity, C = questions.find((q) => q.id === "B3-R4C").activity;
  const right = Exam.markFix(A, [{ line: 2, text: A.errors[0].fix[0] }], [true]);
  check(right.total === 2 && right.max === 2, "Fix (one error): the right line and a working correction score 2/2");
  const planWrongLine = Exam.fixPlan(A, [{ line: 3, text: A.errors[0].fix[0] }]);
  check(planWrongLine[0].line === null && planWrongLine[0].programs.length === 1 && planWrongLine[0].programs[0].target === 2 && Exam.markFix(A, [{ line: 3, text: "x" }], [true]).total === 1,
    "Fix: a working correction against the wrong line number still gets the correction mark (tried at the error's line), not the line mark");
  check(Exam.markFix(A, [{ line: 2, text: "if room > 100 and room <= 150:" }], [false]).total === 1 && Exam.fixPlan(A, [{ line: 2, text: "" }])[0].programs.length === 0,
    "Fix: the right line with a correction that doesn't work scores 1/2; an empty correction runs nothing");
  const pc = Exam.fixPlan(C, [{ line: 6, text: "if weight >= 15:" }, { line: 2, text: "if weight < 1 or weight > 20:" }]);
  check(pc.map((p) => p.line).join() === "6,2" && pc[0].programs[0].code === Exam.fixedCode(C) && pc[1].programs[0].code === Exam.fixedCode(C) &&
    Exam.markFix(C, [{ line: 6, text: "a" }, { line: 2, text: "b" }], [true, true]).max === 4,
    "Fix (two errors, variant C): four marks; each correction is tested with the other error put right, in either order");
  const dup = Exam.fixPlan(C, [{ line: 2, text: "a" }, { line: 2, text: "b" }]);
  check(dup[0].line === 2 && dup[1].line === null && dup[1].programs.map((p) => p.target).join() === "6", "Fix: the same line given twice earns its line mark once");
  check(Exam.withLine("if a:\n    print(1)", 2, "print(2)") === "if a:\n    print(2)" && Exam.withLine("x = 1", 1, "   y = 2  ") === "y = 2", "Fix: a corrected line goes in at the original line's indent");
  // The line numbers are the ones shown: in ERL, the endif lines count too.
  const nl = Exam.numberedLines(C.code, false);
  check(nl.length === 9 && nl[5].py === 6 && nl[7].text.trim() === "endif" && nl[7].py === null && Exam.numberedLines(C.code, true).length === 7,
    "Fix: ERL numbering includes the endif lines (9 lines; Python's line 6 is line 6), Python's has 7");
}

console.log("Notes");
const noteOf = (qid, aid) => { const i = jobs.findIndex((j) => j.kind === "answer" && j.q.id === qid && j.a.id === aid); return i >= 0 ? results[i].notes : []; };
check(noteOf("C1-Q1", "A6").includes("int"), "A6 carries the int note");
check(noteOf("C1-Q1", "A5").includes("quotes-fixed"), "A5 carries quotes-fixed");
check(noteOf("C1-Q2", "B4").includes("quotes-fixed"), "B4 carries quotes-fixed");
jobs.forEach((j, i) => { if (j.kind === "answer" && j.a.note) check(results[i].notes.includes(j.a.note), j.q.id + " " + j.a.id + ": carries the " + j.a.note + " note"); });
const a5 = jobs.findIndex((j) => j.kind === "answer" && j.q.id === "C1-Q1" && j.a.id === "A5");
check(results[a5].total === 5 && results[a5].points.find((p) => p.id === "BP3").awarded === 0, "A5 in the bowling question: 5/6, with BP3 lost");
// Feedback: the JSON's own text, unchanged. A missed point whose mistake the marker names gets that mistake's line from
// the same mark point (EM1b), and only when a test answer or extra check expects it.
const feedbackOk = (j, r) => r.points.every((p) => {
  const m = j.q.markPoints.find((x) => x.id === p.id);
  const want = ((j.a || j.x || {}).misconception || {})[p.id];
  return want ? p.misconception === want && p.feedback === m.misconceptions[want] : !p.misconception && p.feedback === m.feedback;
});
const markedJobs = jobs.map((j, i) => [j, results[i]]).filter(([j]) => ["model", "answer", "extra"].includes(j.kind));
const badFeedback = markedJobs.filter(([j, r]) => !feedbackOk(j, r)).map(([j]) => j.q.id + " " + (j.a ? j.a.id : j.x ? j.x.what : "model"));
check(!badFeedback.length, "every mark point's feedback is the JSON's own text, unchanged (or its named mistake's line, where expected)" + (badFeedback.length ? " " + JSON.stringify(badFeedback) : ""));
jobs.forEach((j, i) => {
  const want = (j.a || j.x || {}).misconception;
  if (!want || !["answer", "extra"].includes(j.kind)) return;
  for (const [pid, mid] of Object.entries(want)) {
    const p = results[i].points.find((x) => x.id === pid);
    check(p && p.awarded === 0 && p.misconception === mid, j.q.id + " " + (j.a ? j.a.id : j.x.what) + ": " + pid + " is missed and names the mistake " + mid);
  }
});
// Theo's answer (decision 21): marked 4/6 before EM1b; fair mark 5/6 with only BP3 lost, and the "never stops" line.
const b7 = jobs.findIndex((j) => j.kind === "answer" && j.q.id === "C1-Q2" && j.a.id === "B7");
check(b7 >= 0 && results[b7].total === 5 && results[b7].points.filter((p) => p.awarded === 0).map((p) => p.id).join() === "BP3" &&
  /never stops/.test(results[b7].points.find((p) => p.id === "BP3").feedback), "B7 (always-true or): 5/6, only BP3 lost, with the \"Your loop never stops\" feedback");
const b2 = jobs.findIndex((j) => j.kind === "answer" && j.q.id === "C1-Q2" && j.a.id === "B2");
check(results[b2].points.find((p) => p.id === "BP4").awarded === 0, "B2 still loses BP4 (name and score asked together): the follow-through doesn't excuse it");
// EM4: the two B3 mistakes the marker names, and the syntax repairs still penalised once.
const ans = (qid, aid) => results[jobs.findIndex((j) => j.kind === "answer" && j.q.id === qid && j.a.id === aid)];
check(ans("B3-Q1", "V").notes.includes("missing-variable") && !ans("B3-Q1", "V").notes.includes("syntax-fixed") && ans("B3-Q1", "V").total === 3,
  "B3: height >= 120 and <= 200 is repaired so it can be marked, noted as its own mistake (not a syntax slip), and loses only MP3 (3/4)");
check(ans("B3-Q2", "C").points.find((p) => p.id === "MP2").misconception === "or-constant" && /on its own counts as true/.test(ans("B3-Q2", "C").points.find((p) => p.id === "MP2").feedback),
  "B3: day == \"Sat\" or \"Sun\" gets its own feedback line (always true)");
check(ans("B3-Q1", "W").notes.includes("syntax-fixed") && ans("B3-Q1", "W").points.find((p) => p.id === "MP2").reason === "penalised-once" && ans("B3-Q2", "Q").notes.includes("quotes-fixed"),
  "B3: => and =< are repaired and penalised once; missing quotes still penalised once");
check(ans("B3-Q3", "Q").points.find((p) => p.id === "MP2").reason === "penalised-once" && ans("B3-Q3", "Q").points.find((p) => p.id === "MP3").awarded === 1,
  "B3-Q3 (decision 34): member == yes is penalised once on MP2, the member check, not MP3");
// Decision 34: int()/float() round input() with a text stop value: full marks with the cast-text note (the C1 X answers);
// when the rerun can't get past the crash, the points those tests decide are "check yourself", never lost.
check(["C1-R1C", "C1-R2C", "C1-R4C"].every((id) => ans(id, "X").total === 4 && ans(id, "X").notes.includes("cast-text") && !ans(id, "X").notes.includes("cast-unsure")),
  "decision 34: a cast round the input with a text stop value (charity, bake sale, library) gets full marks with the cast-text note");
{
  const lib = questions.find((q) => q.id === "C1-R4C");
  const [stuck, fine] = runMarker([
    { code: "total = 0\nbooks = input('Books: ')\nn = int(books)\nwhile books != 'done':\n    total = total + n\n    books = input('Books: ')\n    n = int(books)\nprint(total)\n", question: lib },
    { code: lib.modelPython, question: lib },
  ]);
  const bp3 = stuck.points.find((p) => p.id === "BP3");
  check(stuck.notes.includes("cast-unsure") && bp3.awarded === null && bp3.status === "unsure" && stuck.points.every((p) => p.awarded !== 0) && !fine.notes.length,
    "decision 34: a cast the marker can't take off (int(books) on its own line, before the check) sends the points its tests decide to \"check yourself\", never a lost mark (" + JSON.stringify(stuck.points.map((p) => p.awarded)) + ")");
  check(Exam.NOTE_TEXT["cast-text"] && Exam.NOTE_TEXT["cast-unsure"] && /check for the stop word first/.test(Exam.NOTE_TEXT["cast-text"]), "the cast-text and cast-unsure notes have their student-facing lines");
}
check(ans("C1-Q3", "O").points.filter((p) => p.awarded === 0).map((p) => p.id).join() === "MP1" && ans("C1-Q3", "G").points.filter((p) => p.awarded === 0).map((p) => p.id).join() === "MP6",
  "Concert tickets (decision 34): asking only before the loop loses MP1 only; while tickets >= 0 loses MP6 only");

// ---------- 3. Rung 4 steps (combination packs, every variant), rung 3 gaps, and the slips the marker repairs ----------
console.log("Rung 4 steps, rung 3 gaps and repairs");
const C1 = data.packs.find((p) => p.id === "C1");
const q4 = C1.questions.find((q) => q.id === "C1-R4"); // the football club (stop value -1)
const steps = q4.activity.steps;
const stepJobs = [];
for (const s of steps) {
  stepJobs.push({ code: q4.modelPython, question: q4, check: s.check, want: true, what: "the model answer passes step " + s.n });
  stepJobs.push({ code: "", question: q4, check: s.check, want: false, what: "an empty answer fails step " + s.n });
}
stepJobs.push({ code: "goals = int(input('Goals: '))\n", question: q4, check: steps[0].check, want: true, what: "step 1 passes on its own" });
stepJobs.push({ code: "goals = int(input('Goals: '))\ntotal = 0\ntotal = total + goals\n", question: q4, check: steps[1].check, want: true, what: "step 2 passes before the loop is written" });
stepJobs.push({ code: "goals = int(input('Goals: '))\ntotal = 0\nwhile goals != 0:\n    total = total + goals\n    goals = int(input('Goals: '))\n", question: q4, check: steps[2].check, want: false, what: "step 3 fails with != 0 (a 0-0 match would stop it)" });
stepJobs.push({ code: "goals = int(input('Goals: '))\ntotal = 0\nwhile goals != -1:\n    total = total + goals\n    goals = int(input('Goals: '))\n", question: q4, check: steps[2].check, want: true, what: "step 3 passes with != -1" });
stepJobs.push({ code: "total = 0\ngoals = input('Goals: ')\nwhile goals != -1:\n    total = total + goals\n    goals = input('Goals: ')\nprint(total)\n", question: q4, check: steps[3].check, want: true, what: "step 4 passes without int() (int note)" });
// EM3 section 6: Next and Show answer put each rung 4 step's correct code in, so the next step builds on working code.
// Each step's code must pass that step and every step before it, and the last must be the model answer: every variant.
for (const q of data.packs.filter((p) => p.kind === "combination").flatMap((p) => Exam.questionsAt(p, 4))) {
  const st = q.activity.steps;
  check(st.every((s) => typeof s.code === "string" && s.code.trim()) && st[st.length - 1].code + "\n" === q.modelPython, q.id + " rung 4: every step has its code, and the last step's is the model answer");
  st.forEach((s, i) => { for (let k = 0; k <= i; k++) stepJobs.push({ code: s.code, question: q, check: st[k].check, want: true, what: q.id + " step " + s.n + "'s code passes step " + st[k].n }); });
}
const stepResults = runMarker(stepJobs.map((j) => ({ code: j.code, question: j.question, check: j.check })));
stepJobs.forEach((j, i) => check(stepResults[i].passed === j.want, j.what + " (got " + stepResults[i].passed + ")"));
check(stepResults[stepJobs.findIndex((j) => /without int/.test(j.what))].notes.includes("int"), "a step marked without int() carries the int note");
// Rung 3 (combination): Show answer's gaps, read from each variant's model program, are accepted and the program works.
{
  const gapJobs = [];
  for (const q of data.packs.filter((p) => p.kind === "combination").flatMap((p) => Exam.questionsAt(p, 3))) {
    const f = q.activity;
    const gapAns = Exam.gapAnswers(f, q.modelPython);
    check(gapAns && gapAns.length === f.gaps.length && Exam.checkGaps(f, gapAns).every(Boolean), q.id + " rung 3: Show answer's gaps (read from the model program: " + JSON.stringify(gapAns) + ") are accepted");
    if (gapAns) gapJobs.push({ q, code: Exam.fillCode(f, gapAns), question: q, runTests: f.tests });
  }
  const gr = runMarker(gapJobs);
  gapJobs.forEach((j, i) => check(j.q.activity.tests.every((id) => Exam.runPasses(j.q.tests.find((t) => t.id === id), gr[i][id])), j.q.id + " rung 3: the completed program works on the rung's tests"));
}

const q1 = questions.find((q) => q.id === "C1-Q1");
const slip = runMarker([
  { code: "games = int(input('g'))\nwhile games != 0\n    member = input('m')\n    if member = 'yes':\n        print(games * 3.5)\n    else:\n        print(games * 5)\n    games = int(input('g'))\n", question: q1 },
  { code: "games = int(input('g')\nwhile games != 0:\n    print(games)\n", question: q1 },
  { code: "", question: q1 },
]);
check(slip[0].notes.includes("syntax-fixed") && slip[0].total === 5, "a missing colon and = for == are repaired, penalised once (5/6): got " + slip[0].total);
check(slip[1].notes.includes("does-not-parse") && slip[1].points.every((p) => p.status === "unsure"), "code that still won't parse: every point unsure");
check(slip[2].total === 0 && slip[2].points.every((p) => p.awarded === 0), "an empty answer scores 0");

// ---------- 4. The marker's general rules (EM4), each with an answer that passes and one that fails ----------
console.log("Marker rules (EM4)");
{
  const T = (id, extra) => Object.assign({ id, inputs: [] }, extra);
  const Q = (tests, given) => Object.assign({ id: "unit", marks: 1, tests, markPoints: [] }, given ? { given } : {});
  const rj = [];
  const add = (what, q, chk, pass, fail) => {
    rj.push({ what: what + ": passes", code: pass, question: q, check: chk, want: true });
    for (const f of [].concat(fail)) rj.push({ what: what + ": fails " + JSON.stringify(f.slice(0, 60)), code: f, question: q, check: chk, want: false });
  };
  // Given code, and a test that replaces it (so a hard-coded answer fails).
  const qg = Q([T("a", { expectText: ["21", "25"], expectNotText: ["18"] }), T("b", { given: "temps = [30, 10]\n", expectText: ["30"], expectNotText: ["10"] })], "temps = [18, 21, 25, 19]\n");
  add("given code, replaced by a test", qg, { rule: "prints_text", tests: ["a", "b"] }, "for t in temps:\n    if t > 20:\n        print(t)\n", "print(21)\nprint(25)\n");
  // Function tests: a call with arguments and the value returned; no input; code outside the function doesn't stop it.
  const qf = Q([T("c1", { call: { name: "area", args: [3, 4] }, expectReturn: 12 }), T("c2", { call: { name: "area", args: [2.5, 2] }, expectReturn: 5 })]);
  const good = "def area(length, width):\n    return length * width\n\nprint(area(int(input('L')), int(input('W'))))\n";
  add("a function with the right name and number of parameters", qf, { rule: "defines_function", name: "area", params: 2 }, good, ["def area(l):\n    return l * l\n", "def Area(l, w):\n    return l * w\n"]);
  add("the parameter not overwritten by input()", qf, { rule: "param_not_input", name: "area" }, good, "def area(l, w):\n    l = int(input())\n    return l * w\n");
  add("return, not print, checked by calling it", qf, { rule: "returns", name: "area", tests: ["c1", "c2"] }, good,
    ["def area(l, w):\n    print(l * w)\n", "def area(l, w):\n    return l + w\n", "def area(l, w):\n    l = int(input())\n    return l * w\n"]);
  const qv = Q([T("g", { expectVars: { tax: 8 } })], "def vat(price):\n    return price * 0.2\n");
  add("the given function called, not redefined (B9)", qv, { rule: "calls_given", name: "vat" }, "tax = vat(40)\n", ["def vat(p):\n    return p * 0.2\ntax = vat(40)\n", "tax = 40 * 0.2\n"]);
  add("a variable holding a value after the run", qv, { rule: "var_holds", tests: ["g"] }, "tax = vat(40)\n", ["print(vat(40))\n", "tax = vat(4)\n"]);
  // Text outputs: contains, equals, a value outside the quotes (B11), a variable stored (B10).
  const qs = Q([T("s", { expectText: ["Your score is 7"] })], "score = 7\n");
  add("a value printed outside the quotes (B11)", qs, { rule: "prints_value", name: "score", tests: ["s"] }, "print(\"Your score is\", score)\n", ["print(\"Your score is score\")\n", "print(\"Your score is 7\")\n"]);
  const qe = Q([T("e", { inputs: ["Leeds", "York"], spare: ["Hull"], expectOutput: "Leeds to York" })]);
  add("the output equals a line", qe, { rule: "prints_text", tests: ["e"] }, "a = input()\nb = input()\nprint(a + \" to \" + b)\n", ["a = input()\nb = input()\nprint(a, b)\n", "a = input()\nb = input()\nprint(a + \" to \" + b)\nprint(\"Done\")\n"]);
  const ql = Q([T("u", { expectVars: { loud: "HELLO" } })], "message = \"hello\"\n");
  add("stored in the variable loud (B10)", ql, { rule: "var_holds", tests: ["u"] }, "loud = message.upper()\nprint(loud)\n", "print(message.upper())\n");
  // Given identifiers: a renamed one loses the mark (ER 2024).
  const qn = Q([T("n", { inputs: ["4471"], spare: ["1"] })]);
  add("a given identifier used", qn, { rule: "uses_name", name: "memberNum" }, "memberNum = input(\"Number: \")\n", "member_num = input(\"Number: \")\n");
  add("the input stored in the named variable", qn, { rule: "input_stored", names: ["memberNum"] }, "memberNum = input()\n", "memberNo = input()\n");
  // Files (B15): files made before the run, checked after; every test starts with clean files.
  const qfile = Q([T("f", { inputs: ["Ann"], spare: ["x"], files: { "visits.txt": "Bob\n" }, expectFiles: { "visits.txt": "Bob\nAnn\n" } }),
    T("f2", { inputs: ["Cy"], spare: ["x"], expectFiles: { "visits.txt": "Cy\n" } })]);
  add("a file appended to, and each test's files fresh", qfile, { rule: "file_contains", tests: ["f", "f2"] }, "name = input()\nf = open(\"visits.txt\", \"a\")\nf.write(name + \"\\n\")\nf.close()\n",
    ["name = input()\nf = open(\"visits.txt\", \"w\")\nf.write(name + \"\\n\")\nf.close()\n", "name = input()\nf = open(\"visit.txt\", \"a\")\nf.write(name + \"\\n\")\nf.close()\n"]);
  const qread = Q([T("r", { files: { "guests.txt": "Ann\nBob\n" }, expectText: ["Ann", "Bob"] })]);
  add("a file read before the program runs", qread, { rule: "prints_text", tests: ["r"] }, "f = open(\"guests.txt\")\nfor line in f:\n    print(line.strip())\nf.close()\n", "f = open(\"guest.txt\")\nprint(f.read())\n");
  // Random (B17): a fixed sequence for randint / choice / random; the call inside the loop; an off-by-one range accepted.
  const qr = Q([T("d", { random: { randint: [4] }, expectVars: { dice: 4 }, expectText: ["4"] }), T("q", { random: { randint: [2, 5, 7] }, expectText: ["2", "5", "7"] }),
    T("c", { random: { choice: ["Zoe"] }, expectText: ["Zoe"] }), T("x", { random: { random: [0.25] }, expectText: ["0.25"] })], "names = [\"Ann\", \"Zoe\"]\n");
  add("random.randint gives the test's number", qr, { rule: "passes_tests", tests: ["d"] }, "import random\ndice = random.randint(1, 6)\nprint(dice)\n", "dice = 4\nprint(5)\n");
  add("from random import randint too", qr, { rule: "prints_text", tests: ["d"] }, "from random import randint\ndice = randint(1, 6)\nprint(dice)\n", "print(6)\n");
  add("random.choice and random.random give the test's values", qr, { rule: "prints_text", tests: ["c", "x"] }, "import random\nprint(random.choice(names))\nprint(random.random())\n", "print(names[0])\nprint(0.5)\n");
  add("a new random number inside the loop (by what it prints)", qr, { rule: "prints_text", tests: ["q"] }, "import random\nfor i in range(3):\n    print(random.randint(1, 12))\n",
    "import random\na = random.randint(1, 12)\nfor i in range(3):\n    print(a)\n");
  add("the random call inside the loop (by the code)", qr, { rule: "call_in_loop", name: "randint" }, "import random\nfor i in range(3):\n    print(random.randint(1, 12))\n",
    "import random\na = random.randint(1, 12)\nfor i in range(3):\n    print(a)\n");
  add("an off-by-one range accepted (OCR 2023)", qr, { rule: "randint_range", lo: 1, hi: 6, tolerance: 1 }, "import random\ndice = random.randint(0, 6)\n", "import random\ndice = random.randint(1, 10)\n");
  add("the range exact when there's no tolerance", qr, { rule: "randint_range", lo: 1, hi: 6 }, "import random\ndice = random.randint(1, 6)\n", "import random\ndice = random.randint(0, 6)\n");
  // Loop count tolerance: ±1 where the brief says so, else exact.
  const qc = Q([T("lap", { inputs: ["1", "2", "3", "4"], spare: ["9"] })]);
  const loop = (n) => "for i in range(" + n + "):\n    t = input()\n    print(t)\n";
  add("repeats 4 times, with a tolerance of 1", qc, { rule: "repeat_count", tests: ["lap"], count: 4, tolerance: 1 }, loop(3), loop(2));
  add("repeats exactly 4 times", qc, { rule: "repeat_count", tests: ["lap"], count: 4 }, loop(4), [loop(3), loop(5)]);
  add("output lines counted", qc, { rule: "repeat_count", tests: ["lap"], count: 4, by: "lines" }, loop(4), loop(3));
  // Two conditions (B3): the variable missing on one side, a constant on its own, and groups of tests (boundaries).
  const qb = Q([T("lo", { inputs: ["0"], spare: ["5"] }), T("in", { inputs: ["5"], spare: ["5"] }), T("hi", { inputs: ["11"], spare: ["5"] }), T("one", { inputs: ["1"], spare: ["5"] })]);
  add("groups: inclusive boundaries", qb, { rule: "groups", groups: [["one", "in"], ["lo", "hi"]] }, "x = int(input())\nif x >= 1 and x <= 10:\n    print(\"OK\")\n",
    ["x = int(input())\nif x > 1 and x < 10:\n    print(\"OK\")\n", "x = int(input())\nprint(\"OK\")\n"]);
  add("failIf: the variable missing after and (repaired, still loses this check)", qb, { rule: "groups", groups: [["one", "in"], ["lo", "hi"]], failIf: ["missing-variable"] },
    "x = int(input())\nif x >= 1 and x <= 10:\n    print(\"OK\")\n", "x = int(input())\nif x >= 1 and <= 10:\n    print(\"OK\")\n");
  const qday = Q([T("sat", { inputs: ["Sat"], spare: ["Mon"] }), T("mon", { inputs: ["Mon"], spare: ["Mon"] })]);
  add("failIf: a constant on its own in a condition", qday, { rule: "uses_name", name: "day", failIf: ["or-constant"] }, "day = input()\nif day == \"Sat\" or day == \"Sun\":\n    print(\"Free\")\n",
    "day = input()\nif day == \"Sat\" or \"Sun\":\n    print(\"Free\")\n");
  add("compares a variable with a value", qday, { rule: "compares", name: "day", values: ["Sat"] }, "day = input()\nif day == \"Sat\":\n    print(1)\n", "day = input()\nif day:\n    print(1)\n");
  // all, and the structure a check falls back on when it follows through.
  add("all: every check must pass", qb, { rule: "all", checks: [{ rule: "if_tests_input_var" }, { rule: "prints_text", tests: ["in"] }] },
    "x = int(input())\nif x > 0:\n    print(x)\n", "x = int(input())\nprint(x)\n");
  // Content batch 1 (B1, B2, B4, B6, B8): the new general rules, each with an answer that passes and one that fails.
  const q1 = Q([T("ly", { inputs: ["Leeds", "York"], spare: ["Hull"], expectLine: ["Leeds to York"] })]);
  add("expectLine: the text on one line, case and spaces ignored", q1, { rule: "prints_text", tests: ["ly"] },
    "a = input()\nb = input()\nprint(a + \"to\" + b)\n", ["a = input()\nb = input()\nprint(a)\nprint(\"to\")\nprint(b)\n", "a = input()\nb = input()\nprint(b, \"to\", a)\n"]);
  add("input_stored nth: the first input() stored", q1, { rule: "input_stored", nth: 1 }, "a = input()\nb = input()\n", ["input()\nb = input()\n", "input(\"A\") = a\nb = input()\n"]);
  add("input_stored nth 2, distinctVars: the second input() in a variable of its own", q1, { rule: "input_stored", nth: 2, distinctVars: true },
    "a = input()\nb = input()\n", ["a = input()\na = input()\n", "a = input()\nprint(input())\n"]);
  add("input_stored names: a line written the wrong way round doesn't store", qn, { rule: "input_stored", names: ["memberNum"] }, "memberNum = input()\n", "input(\"Number: \") = memberNum\n");
  add("shows_text: the prompt in input() or in a print()", qn, { rule: "shows_text", text: "Enter your postcode" },
    "postcode = input(\"Enter your postcode: \")\n", ["postcode = input(\"Postcode: \")\n", "postcode = input()\n"]);
  add("shows_text: a print() before input() counts", qn, { rule: "shows_text", text: "Enter your postcode" }, "print(\"Enter your postcode: \")\npostcode = input()\n", "print(\"Hello\")\n");
  add("has_loop", qc, { rule: "has_loop" }, loop(4), "t = input()\nprint(t)\n");
  add("has_loop withInput: a one-line total += int(input())", qc, { rule: "has_loop", withInput: true }, "t = 0\nfor i in range(4):\n    t += int(input())\n", "t = int(input())\nfor i in range(4):\n    print(t)\n");
  add("any: one of the checks", qc, { rule: "any", checks: [{ rule: "range_count", count: 4 }, { rule: "repeat_count", tests: ["lap"], count: 4 }] },
    "i = 0\nwhile i < 4:\n    print(input())\n    i += 1\n", loop(3));
  add("range_count: a for over range(…) with numbers that runs n times", qc, { rule: "range_count", count: 4 }, "for i in range(1, 5):\n    pass\n",
    ["for i in range(1, 4):\n    pass\n", "for i in range(n):\n    pass\n"]);
  add("prints_in_loop: a value read from input() printed inside a loop", qc, { rule: "prints_in_loop" }, "x = input()\nwhile x != \"0\":\n    print(x)\n    x = input()\n",
    "x = input()\nfor i in range(3):\n    print(i)\n");
  add("counter_used_in_loop: the loop counter in a print inside the loop", qc, { rule: "counter_used_in_loop" }, "n = 7\nfor i in range(1, 13):\n    print(n * i)\n",
    "n = 7\nfor i in range(1, 13):\n    print(n)\n");
  add("init_before_loop: set to 0 before the loop, used in it, not reset inside", qc, { rule: "init_before_loop", value: 0 },
    "total = 0\nfor i in range(4):\n    total = total + int(input())\nprint(total)\n", ["for i in range(4):\n    total = 0\n    total = total + int(input())\n", "total = 0\nfor i in range(4):\n    total = 0\n    total += int(input())\n"]);
  add("init_before_loop atLeast 2: total and count (a, b = 0, 0 counts)", qc, { rule: "init_before_loop", value: 0, atLeast: 2 },
    "total, weeks = 0, 0\nwhile total < 10:\n    total += int(input())\n    weeks += 1\n", "total = 0\nwhile total < 10:\n    total += int(input())\n");
  const qm = Q([T("m", {})], "marks = [50, 20, 70]\n");
  add("loops_over: every item of the array", qm, { rule: "loops_over", name: "marks", length: 3 },
    "for m in marks:\n    print(m)\n", ["for i in range(1, 3):\n    print(marks[i])\n", "for i in range(2):\n    print(marks[i])\n"]);
  add("loops_over: range(len(…)), range(n) and while i < len(…)", qm, { rule: "loops_over", name: "marks", length: 3 },
    "i = 0\nwhile i < len(marks):\n    print(marks[i])\n    i += 1\n", "i = 1\nwhile i < 2:\n    i += 1\n");
  add("repeat_count by either: inputs taken or lines output", qc, { rule: "repeat_count", by: "either", count: 4, tests: ["lap"] },
    "t = input()\nfor i in range(4):\n    print(t)\n", "for i in range(3):\n    t = input()\n    print(t)\n");
  add("update_in_if op add: a count going up inside an if", qm, { rule: "update_in_if", op: "add" },
    "c = 0\nfor m in marks:\n    if m >= 50:\n        c = c + 1\n", ["c = 0\nfor m in marks:\n    if m >= 50:\n        c = c\n", "c = 0\nfor m in marks:\n    c += 1\n"]);
  const qs2 = Q([T("s", { inputs: ["3", "7"], spare: ["1"] })], "secret = 7\n");
  add("loop_test_compares name: the while test uses the variable", qs2, { rule: "loop_test_compares", name: "secret" },
    "g = int(input())\nwhile g != secret:\n    g = int(input())\n", "g = int(input())\nwhile g != 7:\n    g = int(input())\n");
  add("loop_test_compares: while True with an if … break counts", qs2, { rule: "loop_test_compares", value: 0 },
    "while True:\n    x = int(input())\n    if x == 0:\n        break\n", "while True:\n    x = int(input())\n    if x == 0:\n        print(x)\n");
  const qcodes = Q([T("c", {})], "code1 = \"A\"\ncode2 = \"A\"\n");
  add("compares other: one variable with the other", qcodes, { rule: "compares", name: "code1", other: "code2" },
    "if code2 != code1:\n    print(1)\n", "if code1 == \"A\":\n    print(1)\n");
  // Batch 1 review (decision 35): products counted, "at least n", a test that shows nothing, a print showing an input
  // value with a word, and while x > 0 named when the stop value is 0.
  const qt = Q([T("tt", { inputs: ["7"], spare: ["3"], expectNumbers: [7, 14, 21, 28, 35, 42, 49, 56, 63, 70, 77, 84] })]);
  add("repeat_count by products: a heading line doesn't count, an extra time round does", qt, { rule: "repeat_count", by: "products", count: 12, tests: ["tt"] },
    "n = int(input())\nprint(\"Times table for\", n)\nfor i in range(1, 13):\n    print(n, \"x\", i, \"=\", n * i)\nprint(\"Done\")\n",
    ["n = int(input())\nfor i in range(1, 14):\n    print(n * i)\n", "n = int(input())\nfor i in range(1, 12):\n    print(n * i)\n"]);
  add("repeat_count by products: 7 x 0 to 7 x 11 is still 12 times round", qt, { rule: "repeat_count", by: "products", count: 12, tests: ["tt"] },
    "n = int(input())\nfor i in range(12):\n    print(n, \"x\", i, \"=\", n * i)\n", "n = int(input())\nprint(n)\n");
  add("update_in_if atLeast: the if tests at least 50", qm, { rule: "update_in_if", op: "add", atLeast: 50 },
    "c = 0\nfor m in marks:\n    if 49 < m:\n        c += 1\n", ["c = 0\nfor m in marks:\n    if m > 50:\n        c += 1\n", "c = 0\nfor m in marks:\n    if m >= 5:\n        c += 1\n"]);
  add("prints_nothing: the test shows nothing", qm, { rule: "prints_nothing", tests: ["m"] }, "c = len(marks)\n", ["print(len(marks))\n", "c = marks[9]\n"]);
  add("shows_text withInputVar: a print showing an input value with the word", q1, { rule: "shows_text", text: "to", withInputVar: true },
    "s = input()\ns = input()\nprint(s, \"to\", s)\n", ["s = input()\nprint(\"Going to York\")\n", "s = input()\nprint(s, \"total\")\n"]);
  const qz = Q([T("z", { inputs: ["3", "0"], spare: ["5"] })]);
  add("failIf stop-zero-gt: while x > 0 when the stop value is 0", qz, { rule: "finishes_on_stop", tests: ["z"], spareUnused: true, failIf: ["stop-zero-gt"] },
    "x = int(input())\nwhile x != 0:\n    x = int(input())\n", ["x = int(input())\nwhile x > 0:\n    x = int(input())\n", "x = int(input())\nwhile 0 < x:\n    x = int(input())\n", "x = int(input())\nwhile x >= 1:\n    x = int(input())\n"]);
  const rr = runMarker(rj);
  rj.forEach((j, i) => check(rr[i].passed === j.want, j.what + " (got " + rr[i].passed + ")"));
  // The wrong-way-round repair (batch 1): turned round so the rest can be marked, noted as its own mistake (not a syntax
  // slip), and only the variable that line should have stored isn't counted as stored.
  const wq = { id: "ww", marks: 2, tests: [T("t", { inputs: ["Ann", "42"], spare: ["x"], expectText: ["Ann 42"] })], markPoints: [
    { id: "MP1", block: "B1", text: "", feedback: "f1", check: { rule: "input_stored", names: ["name"] }, misconceptions: { "wrong-way-round": "turned" } },
    { id: "MP2", block: "B11", text: "", feedback: "f2", check: { rule: "prints_text", tests: ["t"] } }] };
  const [ww] = runMarker([{ code: "input(\"Name: \") = name\nage = input(\"Age: \")\nprint(name, age)\n", question: wq }]);
  check(ww.notes.join() === "wrong-way-round" && ww.points[0].awarded === 0 && ww.points[0].misconception === "wrong-way-round" && ww.points[0].feedback === "turned" && ww.points[1].awarded === 1,
    "repair: input(\"…\") = name is turned round (note wrong-way-round, not syntax-fixed), loses only the mark that names name, with its own feedback line");
  // Batch 1 page logic: a Read item's answer from a run (the last line, or a count of lines), and the ERL view of a
  // print with several values (a space between each) and of += (ERL has none).
  check(Exam.readShown({ lastLine: true }, "a\nb\n\n") === "b" && Exam.readShown({ countOf: "Ticket" }, "Ticket 1\nTicket 2\nPrinted 2") === "2" && Exam.readShown({}, "x\ny") === "x\ny",
    "readShown: the last line (lastLine), the lines containing a text (countOf), else the whole output");
  check(Exam.toErlLine("print(n, \"x\", i, \"=\", n * i)") === "print(str(n) + \" x \" + str(i) + \" = \" + str(n * i))" && Exam.toErlLine("print(a, b)") === "print(str(a) + \" \" + str(b))" &&
    Exam.toErlLine("print(\"Tickets left:\", t)") === "print(\"Tickets left: \" + str(t))",
    "ERL view: print with several values keeps a space between each (print(n, \"x\", i) is str(n) + \" x \" + str(i))");
  check(Exam.toErlLine("total += x") === "total = total + x" && Exam.toErlLine("count -= 2 * n") === "count = count - (2 * n)", "ERL view: += and -= are written out (total = total + x)");
  // The repairs: x >= 1 and <= 10 becomes x >= 1 and x <= 10; => becomes >=; neither changes code Python can read.
  const rep = runMarker([{ code: "x = int(input())\nif x >= 1 and <= 10:\n    print(\"OK\")\n", question: qb, check: { rule: "groups", groups: [["one", "in"], ["lo", "hi"]] } },
    { code: "x = int(input())\nif x => 1 and x =< 10:\n    print(\"OK\")\n", question: qb, check: { rule: "groups", groups: [["one", "in"], ["lo", "hi"]] } }]);
  check(rep[0].passed && rep[0].notes.join() === "missing-variable" && rep[1].passed && rep[1].notes.join() === "syntax-fixed",
    "repairs: the missing variable is put back (note missing-variable); => and =< become >= and <= (note syntax-fixed)");

  // Content batch 2 (B5, B10, B11, B12): the new rules, each with an answer that passes and ones that fail.
  const r2 = [];
  const add2 = (what, q, chk, pass, fail) => {
    r2.push({ what: what + ": passes", code: pass, question: q, check: chk, want: true });
    for (const f of [].concat(fail)) r2.push({ what: what + ": fails " + JSON.stringify(f.slice(0, 60)), code: f, question: q, check: chk, want: false });
  };
  const qa = Q([T("m", {})], "temps = [18, 21, 25]\n");
  add2("indexes_with_counter: temps[i] with the for loop's counter", qa, { rule: "indexes_with_counter", name: "temps" },
    "for i in range(len(temps)):\n    print(temps[i])\n", ["for t in temps:\n    print(temps[t])\n", "for i in range(3):\n    print(temps[1])\n", "for i in range(3):\n    print(temps)\n"]);
  add2("indexes_with_counter: a for-each item", qa, { rule: "indexes_with_counter", name: "temps" }, "for t in temps:\n    print(t)\n", "for t in [1, 2]:\n    print(t)\n");
  add2("indexes_with_counter: a while loop's counter", qa, { rule: "indexes_with_counter", name: "temps" },
    "i = 0\nwhile i < len(temps):\n    print(temps[i])\n    i += 1\n", "i = 0\nwhile i < 3:\n    print(temps[0])\n    i += 1\n");
  add2("compares_bound atLeast: > 20, >= 21 and 20 < x are \"at least 21\"", qa, { rule: "compares_bound", atLeast: 21 },
    "for t in temps:\n    if 20 < t:\n        print(t)\n", ["for t in temps:\n    if t >= 20:\n        print(t)\n", "for t in temps:\n    if t > 21:\n        print(t)\n"]);
  add2("compares_bound atMost with of: one item is compared, not the whole array", qa, { rule: "compares_bound", atMost: 14, of: "temps" },
    "for i in range(3):\n    if temps[i] < 15:\n        print(temps[i])\n", ["for i in range(3):\n    if temps < 15:\n        print(temps[i])\n", "for i in range(3):\n    if temps[i] <= 15:\n        print(i)\n"]);
  const qi = Q([T("p", { inputs: ["0042"], spare: ["9"] })]);
  add2("input_not_cast: the input is kept as text", qi, { rule: "input_not_cast" }, "pin = input()\nprint(len(pin))\n", ["pin = int(input())\nprint(pin)\n", "print(len(\"0042\"))\n"]);
  add2("adds_terms: three values added together", qi, { rule: "adds_terms", count: 3 }, "a = 1\nb = 2\nc = 3\nprint((a + b + c) / 3)\n", "a = 1\nb = 2\nprint(a + b)\n");
  add2("adds_terms: a total built up in a loop", qi, { rule: "adds_terms", count: 3 }, "t = 0\nfor i in range(3):\n    t = t + i\n", "t = 0\nfor i in range(3):\n    t = i\n");
  add2("assigns_op: cost worked out with * 15", qi, { rule: "assigns_op", name: "cost", op: "*", value: 15 }, "area = 4\ncost = 15 * area\n",
    ["area = 4\ncost = area + 15\n", "area = 4\ntotal = area * 15\n"]);
  add2("prints_variable: a print that shows a variable", qi, { rule: "prints_variable" }, "x = 3\nprint(\"x is\", x)\n", "x = 3\nprint(\"x\")\n");
  add2("stores_in_array: a value stored back in an item", qa, { rule: "stores_in_array", name: "temps" }, "for i in range(3):\n    temps[i] += 1\n",
    ["for t in temps:\n    t = t + 1\n", "for i in range(3):\n    print(temps[i] + 1)\n"]);
  add2("prints_after_loop notInLoop: shown once, after the loop", qa, { rule: "prints_after_loop", notInLoop: true },
    "f = False\nfor t in temps:\n    if t == 21:\n        f = True\nif f:\n    print(\"Found\")\n", ["for t in temps:\n    if t == 21:\n        print(\"Found\")\n", "for t in temps:\n    print(t)\nprint(\"Done\")\n"]);
  // Text checks: expectLine ignores colons and needs a number whole; expectCase keeps the case.
  add2("expectLine: colons ignored, a number matched whole (5 or 5.0, not 5.375 or 53)", Q([T("l", { expectLine: ["Bags: 5"] })]), { rule: "prints_text", tests: ["l"] },
    "print(\"Bags\", 5.0)\n", ["print(\"Bags:\", 5.375)\n", "print(\"Bags:\", 53)\n", "print(\"Bags:\")\nprint(5)\n"]);
  add2("expectCase: upper case must be upper case", Q([T("u", { expectCase: ["GO TEAM"] })]), { rule: "prints_text", tests: ["u"] }, "print(\"GO  TEAM\")\n", "print(\"go team\")\n");
  const rr2 = runMarker(r2);
  r2.forEach((j, i) => check(rr2[i].passed === j.want, j.what + " (got " + rr2[i].passed + ")"));
  // The batch 2 repairs: text + number is run again with str() added (note str-added); "a x b" is a * b, outside strings
  // and never next to a keyword (note syntax-fixed).
  const qsc = Q([T("s", { expectLine: ["Score 7"] })], "score = 7\n");
  const qx = Q([T("x", { expectText: ["60"] })]);
  const qk = Q([T("k", { expectText: ["36", "42"] })], "temps = [18, 21]\n");
  const sx = runMarker([{ code: "print(\"Score \" + score)\n", question: qsc, check: { rule: "prints_text", tests: ["s"] } },
    { code: "total = \"Score \"\ntotal += score\nprint(total)\n", question: qsc, check: { rule: "prints_text", tests: ["s"] } },
    { code: "print(\"Score \" + scor)\n", question: qsc, check: { rule: "prints_text", tests: ["s"] } },
    { code: "cost = 4 x 15\nprint(cost)\n", question: qx, check: { rule: "prints_text", tests: ["x"] } },
    { code: "print(\"4 x 15\")\nprint(4 * 15)\n", question: qx, check: { rule: "prints_text", tests: ["x"] } },
    { code: "for x in temps\n    print(x * 2)\n", question: qk, check: { rule: "prints_text", tests: ["k"] } }]);
  check(sx[0].passed && sx[0].notes.includes("str-added") && sx[1].passed && sx[1].notes.includes("str-added") && !sx[2].passed && !sx[2].notes.includes("str-added"),
    "repair (batch 2): \"Score \" + score and += with a number are run again with str() added (note str-added); a misspelt name isn't");
  check(sx[3].passed && sx[3].notes.includes("syntax-fixed") && sx[4].passed && !sx[4].notes.length && sx[5].passed && sx[5].notes.includes("syntax-fixed"),
    "repair (batch 2): 4 x 15 becomes 4 * 15 (note syntax-fixed); \"4 x 15\" in quotes is untouched; for x in … isn't changed when another slip is repaired");

  // Content batch 3 (B7, B9): the function rules and repairs, each with an answer that passes and ones that fail.
  const r3 = [];
  const add3 = (what, q, chk, pass, fail) => {
    r3.push({ what: what + ": passes", code: pass, question: q, check: chk, want: true });
    for (const f of [].concat(fail)) r3.push({ what: what + ": fails " + JSON.stringify(f.slice(0, 60)), code: f, question: q, check: chk, want: false });
  };
  const qvat = Q([T("v", {})], "def vat(price):\n    return price * 0.2\n");
  add3("calls_given args: the given function called with 40 (or a variable set to 40), not redefined", qvat, { rule: "calls_given", name: "vat", args: [40] },
    "price = 40\ntax = vat(price)\n", ["tax = vat(30)\n", "def vat(p):\n    return p * 0.2\ntax = vat(40)\n", "tax = 40 * 0.2\n"]);
  add3("calls_given argFromInput: called with the value typed in", Q([T("i", { inputs: ["5"], spare: ["9"] })], "def vat(price):\n    return price * 0.2\n"),
    { rule: "calls_given", name: "vat", argFromInput: true }, "p = float(input())\nprint(vat(p))\n", ["p = float(input())\nprint(vat(\"p\"))\n", "p = float(input())\nprint(vat(5))\n"]);
  add3("calls_given allowDefined: the answer's own procedure, called", Q([T("t", {})]), { rule: "calls_given", name: "timer", args: [7], allowDefined: true },
    "def timer(m):\n    print(m)\ntimer(7)\n", ["def timer(m):\n    print(m)\n", "def timer(m):\n    print(m)\ntimer(8)\n"]);
  add3("assigns_call: tax holds a call to vat (not written the wrong way round)", qvat, { rule: "assigns_call", name: "tax", func: "vat" },
    "tax = vat(40) + 1\n", ["vat(40) = tax\n", "tax = 8\n", "t = vat(40)\n"]);
  add3("computes_with_params: two different parameters multiplied", qvat, { rule: "computes_with_params", name: "area", op: "*" },
    "def area(l, w):\n    r = w * l\n    return r\n", ["def area(l, w):\n    return l + w\n", "def area():\n    return 3 * 4\n", "def area(l, w):\n    return l * l\n"]);
  add3("computes_with_params value: a parameter and the number", qvat, { rule: "computes_with_params", name: "toMinutes", op: "*", value: 60 },
    "def toMinutes(h):\n    return 60 * h\n", ["def toMinutes(h):\n    return h * 100\n", "def toMinutes(h):\n    return 2 * 60\n"]);
  add3("prints_param: a print in the procedure shows its parameter", qvat, { rule: "prints_param", name: "greet" },
    "def greet(n):\n    print(f\"Hello {n}\")\n", ["def greet(n):\n    return \"Hello \" + n\n", "def greet(n):\n    m = \"Hello \" + n\nprint(m)\n", "def greet():\n    print(\"Hello\")\n"]);
  add3("no_input_in_function: the values come from the parameters", qvat, { rule: "no_input_in_function", name: "greet" },
    "def greet(n):\n    print(n)\nx = input()\n", ["def greet(n):\n    n = input()\n    print(n)\n", "x = input()\n"]);
  add3("not: the check inside fails", qvat, { rule: "not", check: { rule: "param_not_input", name: "f" } }, "def f(a):\n    a = input()\n", "def f(a):\n    return a\n");
  const qd = Q([T("r1", { call: { name: "delivery", args: [29.99] }, expectReturn: 3 }), T("r2", { call: { name: "delivery", args: [30] }, expectReturn: 0 })]);
  add3("returns_or_prints: each call returns its value, or prints it as the only number", qd, { rule: "returns_or_prints", name: "delivery", tests: ["r1", "r2"] },
    "def delivery(t):\n    if t < 30:\n        print(3)\n    else:\n        print(0)\n", ["def delivery(t):\n    if t <= 30:\n        return 3\n    return 0\n", "def delivery(t):\n    print(\"Charge:\", 3, \"of\", 30)\n"]);
  const rr3 = runMarker(r3);
  r3.forEach((j, i) => check(rr3[i].passed === j.want, j.what + " (got " + rr3[i].passed + ")"));
  // The batch 3 repairs: any call written on the left of the = is turned round (note wrong-way-round, not stored); a
  // space in a def name is joined up, and a given function called without brackets gets them (both syntax slips).
  const qm2 = Q([T("m", { call: { name: "toMinutes", args: [2] }, expectReturn: 120 })]);
  const rp = runMarker([{ code: "vat(40) = tax\n", question: qvat, check: { rule: "calls_given", name: "vat", args: [40] } },
    { code: "def to Minutes(hours):\n    return hours * 60\n", question: qm2, check: { rule: "returns", name: "toMinutes", tests: ["m"] } },
    { code: "tax = vat 40\nprint(tax)\n", question: Q([T("b", { expectNumbers: [8] })], "def vat(price):\n    return price * 0.2\n"), check: { rule: "prints_expected", tests: ["b"] } },
    { code: "x = \"vat 40\"\nprint(x)\n", question: Q([T("q", { expectText: ["vat 40"] })], "def vat(price):\n    return price * 0.2\n"), check: { rule: "prints_text", tests: ["q"] } }]);
  check(rp[0].passed && rp[0].notes.join() === "wrong-way-round", "repair (batch 3): vat(40) = tax is turned round so the call is marked (note wrong-way-round)");
  check(rp[1].passed && rp[1].notes.includes("syntax-fixed") && rp[2].passed && rp[2].notes.includes("syntax-fixed") && rp[3].passed && !rp[3].notes.length,
    "repair (batch 3): def to Minutes( is joined up, and vat 40 becomes vat(40) for a given function (note syntax-fixed); \"vat 40\" in quotes is untouched");

  // Content batch 4 (B13–B17): the new rules, each with an answer that passes and ones that fail.
  const r4 = [];
  const add4 = (what, q, chk, pass, fail) => {
    r4.push({ what: what + ": passes", code: pass, question: q, check: chk, want: true });
    for (const f of [].concat(fail)) r4.push({ what: what + ": fails " + JSON.stringify(f.slice(0, 60)), code: f, question: q, check: chk, want: false });
  };
  const q2d = Q([T("t", { inputs: ["1", "2"], spare: ["9"] })], "g = [[1, 2, 3], [4, 5, 6]]\n");
  add4("indexes_2d: row from the first input, column from the second", q2d, { rule: "indexes_2d", name: "g", row: { input: 1 }, col: { input: 2 } },
    "r = int(input())\nc = int(input())\nprint(g[r][c])\n", ["r = int(input())\nc = int(input())\nprint(g[c][r])\n", "r = int(input())\nc = int(input())\nprint(g[r])\n"]);
  add4("indexes_2d: ERL's g[r, c] counts (rewritten for marking)", q2d, { rule: "indexes_2d", name: "g", row: { input: 1 }, col: { input: 2 } }, "r = int(input())\nc = int(input())\nprint(g[r, c])\n", "print(g)\n");
  add4("indexes_2d colsCover: row 0's columns 0, 1 and 2 (or sum of the row)", q2d, { rule: "indexes_2d", name: "g", row: 0, colsCover: [0, 1, 2] },
    "print(g[0][0] + g[0][2] + g[0][1])\n", ["print(g[0][0] + g[1][0])\n", "print(g[0][0] + g[0][1])\n"]);
  add4("indexes_2d col counter: the column from the loop's counter", q2d, { rule: "indexes_2d", name: "g", row: 1, col: "counter" },
    "for d in range(3):\n    print(g[1][d])\n", "for d in range(2):\n    print(g[d][1])\n");
  add4("loops_over_row: for x in g[1], or range(len(g[1]))", q2d, { rule: "loops_over_row", name: "g", row: 1 }, "for x in g[1]:\n    print(x)\n",
    ["for x in g:\n    print(x)\n", "for x in g[0]:\n    print(x)\n"]);
  add4("loops_over_row: range(len(g[1]))", q2d, { rule: "loops_over_row", name: "g", row: 1 }, "for i in range(len(g[1])):\n    print(g[1][i])\n", "for i in range(len(g)):\n    print(g[i][1])\n");
  add4("uses_row: only row 0 (sum(g[0]) or g[0][…])", q2d, { rule: "uses_row", name: "g", row: 0 }, "print(sum(g[0]))\n", ["print(g[0][0] + g[1][0])\n", "print(g[1])\n"]);
  add4("casts: int() round two inputs", q2d, { rule: "casts", func: "int", input: true, count: 2 }, "a = int(input())\nb = int(input())\n", ["a = int(input())\nb = input()\n", "a = float(input())\nb = float(input())\n"]);
  add4("casts str: str(year), an f-string, or the item of a for-each", Q([T("s", {})], "year = 2019\nsurname = \"Khan\"\n"), { rule: "casts", func: "str", name: "year" },
    "x = f\"{surname}{year}\"\n", ["x = surname + year\n", "x = str(surname)\n"]);
  add4("adds_names: one + (or f-string) with both names", Q([T("s", {})], "year = 2019\nsurname = \"Khan\"\n"), { rule: "adds_names", names: ["surname", "year"] },
    "x = surname + str(year)\n", ["x = surname, str(year)\n", "x = surname + \"2019\"\n"]);
  add4("opens_file paramOf mode w: the parameter as the file name", qvat, { rule: "opens_file", paramOf: "save", mode: "w" },
    "def save(n, fn):\n    f = open(fn, \"w\")\n", ["def save(n, fn):\n    f = open(\"x.txt\", \"w\")\n", "def save(n, fn):\n    f = open(fn, \"r\")\n"]);
  add4("opens_file file: no mode counts as reading", qvat, { rule: "opens_file", file: "g.txt", mode: "r" }, "f = open(\"g.txt\")\n", ["f = open(\"g.txt\", \"w\")\n", "f = open(\"h.txt\")\n"]);
  add4("closes_file: close() or a with block", qvat, { rule: "closes_file" }, "with open(\"a.txt\", \"w\") as f:\n    f.write(\"x\")\n", ["f = open(\"a.txt\", \"w\")\nf.close\n", "f = open(\"a.txt\", \"w\")\n"]);
  add4("writes_value paramOf: a write uses a parameter", qvat, { rule: "writes_value", paramOf: "save" }, "def save(n, fn):\n    f = open(fn, \"w\")\n    print(n, file=f)\n",
    ["def save(n, fn):\n    f = open(fn, \"w\")\n    f.write(\"n\")\n", "def save(n, fn):\n    print(n)\n"]);
  add4("reads_file_loop: for line in f, or readline() in a while loop", qvat, { rule: "reads_file_loop" }, "f = open(\"g.txt\")\nline = f.readline()\nwhile line != \"\":\n    line = f.readline()\n",
    ["f = open(\"g.txt\")\nline = f.readline()\nprint(line)\n", "for line in \"g.txt\":\n    print(line)\n"]);
  const qmm = Q([T("m", {})], "sales = [3, 9, 4]\nnames = [\"A\", \"B\", \"C\"]\n");
  add4("running_extreme max alsoSets: the name changed in the same if", qmm, { rule: "running_extreme", find: "max", alsoSets: "names" },
    "hi = 0\nfor i in range(3):\n    if sales[i] >= hi:\n        hi = sales[i]\n        who = names[i]\n",
    ["hi = 0\nfor i in range(3):\n    if sales[i] > hi:\n        hi = sales[i]\n    who = names[i]\n", "hi = 0\nfor i in range(3):\n    if sales[i] < hi:\n        hi = sales[i]\n        who = names[i]\n"]);
  add4("running_extreme min safeStart: a start no value can beat fails", qmm, { rule: "running_extreme", find: "min", safeStart: 1000 },
    "lo = sales[0]\nfor s in sales:\n    if lo > s:\n        lo = s\n", ["lo = 0\nfor s in sales:\n    if s < lo:\n        lo = s\n", "lo = 9999\nfor s in sales:\n    lo = s\n"]);
  add4("running_extreme max safeStart 0: starting above every value fails", qmm, { rule: "running_extreme", find: "max", safeStart: 0 },
    "hi = 0\nfor s in sales:\n    if s > hi:\n        hi = s\n", "hi = 10\nfor s in sales:\n    if s > hi:\n        hi = s\n");
  const qrn = Q([T("r", { random: { randint: [2, 3, 4, 5] } })], "teams = [\"A\", \"B\", \"C\"]\n");
  add4("stores_random: the variable set from randint or choice", qrn, { rule: "stores_random", name: "dice" }, "import random\ndice = random.randint(1, 6)\n", ["import random\nprint(random.randint(1, 6))\n", "dice = 4\n"]);
  add4("random_index: an item picked by a random index (or random.choice)", qrn, { rule: "random_index", name: "teams" },
    "import random\ni = random.randint(0, 2)\nprint(teams[i])\n", ["import random\ni = random.randint(0, 2)\nprint(teams[0])\n", "import random\nprint(random.randint(0, 2))\n"]);
  add4("call_in_loop count 2: two random numbers made inside the loop", qrn, { rule: "call_in_loop", name: "randint", count: 2 },
    "import random\nfor q in range(2):\n    a = random.randint(1, 9)\n    b = random.randint(1, 9)\n", "import random\na = random.randint(1, 9)\nfor q in range(2):\n    b = random.randint(1, 9)\n");
  add4("shows_random: the question shows a random number inside the loop", qrn, { rule: "shows_random" },
    "import random\nfor q in range(2):\n    a = random.randint(1, 9)\n    x = input(f\"{a} x 2 = \")\n", "import random\nfor q in range(2):\n    a = random.randint(1, 9)\n    x = input(\"Answer: \")\n");
  add4("compares_product: the answer compared with a * b (or a variable holding it)", qrn, { rule: "compares_product" },
    "a = 2\nb = 3\np = a * b\nif 6 == p:\n    print(1)\n", ["a = 2\nb = 3\nif 6 == a + b:\n    print(1)\n", "a = 2\nb = 3\nprint(a * b)\n"]);
  const rr4 = runMarker(r4);
  r4.forEach((j, i) => check(rr4[i].passed === j.want, j.what + " (got " + rr4[i].passed + ")"));
  // The batch 4 rewrites: ERL's 2D index and random(), and a missing import random, are accepted with a note; a number +
  // text (adding a table's text values) is not run again with str() added, but text + a number still is.
  const qd6 = Q([T("d", { random: { randint: [4] }, expectNumbers: [4] })]);
  const rw = runMarker([{ code: "import random\ndice = random(1, 6)\nprint(dice)\n", question: qd6, check: { rule: "prints_expected", tests: ["d"] } },
    { code: "dice = random.randint(1, 6)\nprint(dice)\n", question: qd6, check: { rule: "prints_expected", tests: ["d"] } },
    { code: "print(g[1, 2])\n", question: Q([T("g", { expectNumbers: [6] })], "g = [[1, 2, 3], [4, 5, 6]]\n"), check: { rule: "prints_expected", tests: ["g"] } },
    { code: "t = 0\nfor x in [\"1\", \"2\"]:\n    t = t + x\nprint(t)\n", question: Q([T("n", { expectNumbers: [3] })]), check: { rule: "prints_expected", tests: ["n"] } },
    { code: "s = 5\nprint(\"Score \" + s)\n", question: Q([T("s", { expectText: ["Score 5"] })]), check: { rule: "prints_text", tests: ["s"] } }]);
  check(rw[0].passed && rw[0].notes.includes("erl-random") && rw[1].passed && rw[1].notes.includes("import-added") && rw[2].passed && rw[2].notes.includes("erl-index"),
    "rewrite (batch 4): random(1, 6) and a missing import random are put right for marking (notes erl-random, import-added); g[1, 2] is read as g[1][2] (note erl-index)");
  check(!rw[3].passed && !rw[3].notes.includes("str-added") && rw[4].passed && rw[4].notes.includes("str-added"),
    "str-added (batch 4): 0 + \"1\" (a number plus text from a table) isn't run again with str(); \"Score \" + 5 still is");
  // Content batch 5 (C2–C4): the new rules, each with an answer that passes and ones that fail.
  const r5 = [];
  const add5 = (what, q, chk, pass, fail) => {
    r5.push({ what: what + ": passes", code: pass, question: q, check: chk, want: true });
    for (const f of [].concat(fail)) r5.push({ what: what + ": fails " + JSON.stringify(f.slice(0, 60)), code: f, question: q, check: chk, want: false });
  };
  const q5 = Q([T("n", { inputs: ["2", "3", "4"], spare: ["9"] })]);
  add5("loops_input_times: range(n), range(1, n + 1) or a while loop on n", q5, { rule: "loops_input_times" },
    "n = int(input())\nfor i in range(1, n + 1):\n    x = input()\n", ["n = int(input())\nfor i in range(1, n):\n    x = input()\n", "n = int(input())\nfor i in range(3):\n    x = input()\n"]);
  add5("loops_input_times: a while loop that counts to n", q5, { rule: "loops_input_times" }, "n = int(input())\ni = 0\nwhile i < n:\n    i += 1\n", "i = 0\nwhile i < 3:\n    i += 1\n");
  add5("average_after_loop by input: the total over the count, after the loop", q5, { rule: "average_after_loop", by: "input" },
    "n = int(input())\nt = 0\nfor i in range(n):\n    t = t + int(input())\nprint(t / n)\n",
    ["n = int(input())\nt = 0\nfor i in range(n):\n    t = t + int(input())\n    a = t / n\n", "n = int(input())\nt = 0\nfor i in range(n):\n    t = t + int(input())\na = t / 7\n"]);
  add5("average_after_loop by 7: the total over 7", q5, { rule: "average_after_loop", by: 7 }, "t = 0\nfor i in range(7):\n    t += 1\nprint(t / 7)\n", "t = 0\nfor i in range(7):\n    t += 1\nprint(t / 6)\n");
  add5("prints_message: words and a value in one print", q5, { rule: "prints_message" }, "t = 3\nprint(f\"Total {t}\")\n", ["t = 3\nprint(t)\n", "t = 3\nprint(\"Total\")\n"]);
  add5("sets_constant: a variable set to 0 at the top level", q5, { rule: "sets_constant", value: 0 }, "count = 0\n", ["count = 1\n", "for i in range(2):\n    count = 0\n"]);
  add5("compares_bound inFunction: only conditions inside the function", q5, { rule: "compares_bound", atMost: 11, inFunction: "price" },
    "def price(age):\n    if age < 12:\n        return 4\n    return 7\n", ["def price(age):\n    return 7\nage = 3\nif age < 12:\n    print(4)\n", "def price(age):\n    if age <= 12:\n        return 4\n    return 7\n"]);
  add5("compares_bound: a chained comparison counts as its two halves", q5, { rule: "compares_bound", atLeast: 11 }, "a = 12\nif 11 <= a <= 16:\n    print(a)\n", "a = 12\nif 11 < a <= 16:\n    print(a)\n");
  const rr5 = runMarker(r5);
  r5.forEach((j, i) => check(rr5[i].passed === j.want, j.what + " (got " + rr5[i].passed + ")"));
  // Content batch 6 (C5–C8): the new rules, the and-or-swapped mistake and the uncast-input rerun.
  const r6 = [];
  const add6 = (what, q, chk, pass, fail) => {
    r6.push({ what: what + ": passes", code: pass, question: q, check: chk, want: true });
    for (const f of [].concat(fail)) r6.push({ what: what + ": fails " + JSON.stringify(f.slice(0, 60)), code: f, question: q, check: chk, want: false });
  };
  const q6 = Q([T("n", { inputs: ["2"], spare: ["9"] })], "table = [[\"Mon\", \"4\"], [\"Tue\", \"6\"]]\n");
  add6("compares_len: len(…) compared with the value, either way round", q6, { rule: "compares_len", value: 4 },
    "p = input()\nwhile 4 != len(p):\n    p = input()\n", ["p = input()\nwhile len(p) != 5:\n    p = input()\n", "p = input()\nwhile p != 4:\n    p = input()\n", "p = input()\nn = len(p)\n"]);
  add6("compares_all: every value, written out or with in / not in a list", q6, { rule: "compares_all", values: ["A", "B", "C"] },
    "c = input()\nwhile c != \"A\" and c != \"B\" and c != \"C\":\n    c = input()\n",
    ["c = input()\nwhile c != \"A\" and c != \"B\":\n    c = input()\n", "c = input()\nd = input()\nwhile c != \"A\" and d != \"B\" and d != \"C\":\n    c = input()\n"]);
  add6("compares_all: not in a list of them all", q6, { rule: "compares_all", values: ["A", "B", "C"] }, "c = input()\nwhile c not in [\"A\", \"B\", \"C\"]:\n    c = input()\n",
    "c = input()\nwhile c not in [\"A\", \"C\"]:\n    c = input()\n");
  add6("compares_expr +: the answer compared with a + b, or a variable holding it", q6, { rule: "compares_expr", op: "+" },
    "a = 2\nb = 3\ns = a + b\nx = int(input())\nif x == s:\n    print(1)\n", ["a = 2\nb = 3\nx = int(input())\nif x == a * b:\n    print(1)\n", "a = 2\nb = 3\nprint(a + b)\n"]);
  add6("compares_cell: table[i][0] or row[0] compared with the input", q6, { rule: "compares_cell", name: "table", col: 0 },
    "d = input()\nfor row in table:\n    if row[0] == d:\n        print(row[1])\n",
    ["d = input()\nfor row in table:\n    if row[1] == d:\n        print(row[1])\n", "d = input()\nfor i in range(2):\n    if table[0] == d:\n        print(1)\n", "d = input()\nfor row in table:\n    if row[0] == \"Mon\":\n        print(1)\n"]);
  add6("compares_cell with a value: table[i][0] compared with the text", q6, { rule: "compares_cell", name: "table", col: 0, with: "Mon" },
    "for i in range(2):\n    if table[i][0] == \"Mon\":\n        print(1)\n", "for i in range(2):\n    if table[0][i] == \"Mon\":\n        print(1)\n");
  add6("compares_after_loop: two totals compared after the loop, not in it", q6, { rule: "compares_after_loop" },
    "a = 0\nb = 0\nfor i in range(3):\n    a += i\n    b += 1\nif a > b:\n    print(1)\n",
    ["a = 0\nb = 0\nfor i in range(3):\n    a += i\n    b += 1\n    if a > b:\n        print(1)\n", "a = 0\nfor i in range(3):\n    a += i\nif a > 2:\n    print(1)\n"]);
  add6("running_extreme alsoSets *: any other variable set in the same if", qmm, { rule: "running_extreme", find: "max", alsoSets: "*" },
    "hi = 0\nfor i in range(3):\n    s = sales[i]\n    if s > hi:\n        hi = s\n        who = i\n", "hi = 0\nfor i in range(3):\n    s = sales[i]\n    if s > hi:\n        hi = s\n    who = i\n");
  const qShop = Q([T("s", { inputs: ["1"] })], "sales = [[1, 2], [3, 4]]\n");
  add6("loops_over_row row input: a loop over the row typed in", qShop, { rule: "loops_over_row", name: "sales", row: { input: 1 } },
    "shop = int(input())\nt = 0\nfor s in sales[shop]:\n    t += s\n", ["shop = int(input())\nt = 0\nfor s in sales[0]:\n    t += s\n", "shop = int(input())\nt = 0\nfor s in sales:\n    t += s[shop]\n"]);
  const qAge = Q([T("a", { inputs: ["5", "14"], spare: ["9"] })]);
  add6("failIf and-or-swapped: an and that can never be true, or an or that always is", qAge, { rule: "input_stored", failIf: ["and-or-swapped"] },
    "a = int(input())\nwhile a < 11 or a > 18:\n    a = int(input())\n",
    ["a = int(input())\nwhile a < 11 and a > 18:\n    a = int(input())\n", "a = int(input())\nif a >= 11 or a <= 18:\n    print(1)\n", "a = int(input())\nif 11 > a and 18 < a:\n    print(1)\n"]);
  add6("failIf and-or-swapped: a right range check isn't flagged", qAge, { rule: "input_stored", failIf: ["and-or-swapped"] },
    "a = int(input())\nif a >= 11 and a <= 18:\n    print(1)\n", []);
  add6("failIf count-reset (decision 41): a count set back to 0 inside the loop that adds to it", qAge, { rule: "input_stored", failIf: ["count-reset"] },
    "c = 0\nfor i in range(3):\n    a = input()\n    c = c + 1\n", ["for i in range(3):\n    c = 0\n    a = input()\n    c = c + 1\n", "c = 0\nwhile c < 3:\n    a = input()\n    c += 1\n    c = 0\n"]);
  add6("failIf count-reset: a value set inside a loop but never added to isn't a reset count", qAge, { rule: "input_stored", failIf: ["count-reset"] },
    "c = 0\nfor i in range(3):\n    a = input()\n    best = 0\n    c = c + 1\n", []);
  add6("compares_bound eitherWay: the test for an invalid value, with the same boundary, counts", qAge, { rule: "compares_bound", atLeast: 11, eitherWay: true },
    "a = int(input())\nwhile a < 11 or a > 18:\n    a = int(input())\n", ["a = int(input())\nwhile a <= 11 or a > 18:\n    a = int(input())\n", "a = int(input())\nwhile a < 10:\n    a = int(input())\n"]);
  add6("compares_bound eitherWay atMost: a > 18 (or a >= 19) counts for at most 18", qAge, { rule: "compares_bound", atMost: 18, eitherWay: true },
    "a = int(input())\nwhile a < 11 or a >= 19:\n    a = int(input())\n", "a = int(input())\nwhile a < 11 or a >= 18:\n    a = int(input())\n");
  const rr6 = runMarker(r6);
  r6.forEach((j, i) => check(rr6[i].passed === j.want, j.what + " (got " + rr6[i].passed + ")"));
  // The uncast-input rerun: an answer compared with a + b without int() never matches; it is marked as if cast (note "int").
  const qsum = Q([T("s", { random: { randint: [3, 4] }, inputs: ["7"], spare: ["9"], expectText: ["Correct"] })]);
  const ic = runMarker([{ code: "import random\na = random.randint(1, 9)\nb = random.randint(1, 9)\nx = input()\nif x == a + b:\n    print(\"Correct\")\n", question: qsum, check: { rule: "prints_text", tests: ["s"] } },
    { code: "import random\na = random.randint(1, 9)\nb = random.randint(1, 9)\nx = int(input())\nif x == a + b:\n    print(\"Correct\")\n", question: qsum, check: { rule: "prints_text", tests: ["s"] } },
    { code: "x = input()\nif x == \"7\":\n    print(\"Correct\")\n", question: qsum, check: { rule: "prints_text", tests: ["s"] } }]);
  const mv2 = runMarker([{ code: "c = input()\nwhile c != \"A\" and != \"B\" and != \"C\":\n    c = input()\n", question: Q([T("m", { inputs: ["A"] })]), check: { rule: "compares_all", values: ["A", "B", "C"] } }]);
  check(mv2[0].passed && mv2[0].notes.includes("missing-variable"),
    "missing-variable repair (batch 6): two missing variables (c != \"A\" and != \"B\" and != \"C\") both get c back, not the word and");
  check(ic[0].passed && ic[0].notes.includes("int") && ic[1].passed && !ic[1].notes.includes("int") && ic[2].passed && !ic[2].notes.includes("int"),
    "int rerun (batch 6): x = input() compared with a + b is marked as if cast (note int); not when cast, or compared with a text");
  // Decision 39: f.write(name) with no "\n" keeps its marks; where the question asks for it, it gets the write-newline note.
  const nlq = (on) => Object.assign({ id: "nl", marks: 1, tests: [T("v", { inputs: ["Ben"], spare: ["9"], files: { "v.txt": "Ava\n" }, expectFiles: { "v.txt": "Ava\nBen\n" } })],
    markPoints: [{ id: "MP1", block: "B15", text: "", feedback: "f", check: { rule: "file_contains", tests: ["v"] } }] }, on ? { newlineNote: true } : {});
  const nlCode = (w) => "n = input()\nf = open(\"v.txt\", \"a\")\nf.write(" + w + ")\nf.close()\n";
  const nl = runMarker([{ code: nlCode("n"), question: nlq(true) }, { code: nlCode("n + \"\\n\""), question: nlq(true) }, { code: nlCode("n"), question: nlq(false) }]);
  check(nl[0].total === 1 && nl[0].notes.includes("write-newline") && nl[1].total === 1 && !nl[1].notes.includes("write-newline") && !nl[2].notes.includes("write-newline"),
    "write-newline (decision 39): f.write(name) with no \"\\n\" keeps the mark, with the note where the question asks (newlineNote); not with \"\\n\", or where the question doesn't ask");
}

// ---------- 5. The page's own logic (exam.js) ----------
console.log("The Exam Mode page (exam.js)");
{
  // Batch 6: the browser runs a Parsons or Fill rung's tests as the marker does (Exam.testProgram: the test's random
  // numbers and given code first). Each combination pack's rung 2 skeleton and rung 3 model, run that way, pass t1 and t2.
  const jobs = [];
  for (const q of data.packs.filter((p) => p.kind === "combination").flatMap((p) => p.questions.filter((x) => x.rung === 2 || x.rung === 3))) {
    const code = q.rung === 2 ? q.activity.lines.join("\n") : q.modelPython;
    for (const t of q.tests.filter((x) => ["t1", "t2"].includes(x.id))) {
      jobs.push({ q, t, src: Exam.testProgram(q, t, code).code, inputs: t.inputs.concat(t.spare || []) });
    }
  }
  const driver = ["import sys, json", "sys.path.insert(0, " + JSON.stringify(ROOT) + ")", "import harness", "jobs = json.loads(sys.stdin.read())",
    "print(json.dumps([harness.run_code_limited(j['src'], j['inputs'], 2000) for j in jobs]))"].join("\n");
  const res = spawnSync(process.env.PYTHON || "python", ["-c", driver], { input: JSON.stringify(jobs.map((j) => ({ src: j.src, inputs: j.inputs }))), encoding: "utf8", maxBuffer: 1 << 26 });
  const outs = JSON.parse(res.stdout || "[]");
  const bad = jobs.filter((j, i) => !Exam.runPasses(j.t, outs[i])).map((j) => j.q.id + " " + j.t.id);
  check(jobs.length > 0 && outs.length === jobs.length && !bad.length,
    "every combination pack's Parsons skeleton and Fill model pass t1 and t2 when run as the browser runs them (given code and random numbers first: Exam.testProgram)" + (bad.length ? " — " + bad.join(", ") : ""));
  const tp = Exam.testProgram({ given: "x = 1\n" }, { random: { randint: [4] } }, "print(x)");
  check(tp.offset === tp.code.split("\n").length - 1 && /__exam_random\.randint/.test(tp.code) && tp.code.endsWith("x = 1\nprint(x)"),
    "Exam.testProgram puts the random numbers, then the given code, before the code, and counts the lines it adds");
}
const decodeQ = C1.questions.find((q) => q.id === "C1-R1"), decode = decodeQ.activity;
const bm = Exam.markBullets(decode, decode.bulletToCode.map((it) => it.options.find((o) => o.right).code));
check(bm.total === bm.max && bm.max === decode.bulletToCode.length, "decode part 1: the right lines score " + bm.total + "/" + bm.max);
const bw = Exam.markBullets(decode, decode.bulletToCode.map((it) => it.options.find((o) => !o.right).code));
check(bw.total === 0 && bw.points.every((p) => !p.correct && p.answer && p.why && p.point), "decode part 1: wrong lines score 0, each with its reason, the right line and its mark point");
check(decode.bulletToCode.every((it) => Exam.sortedOptions(it).length === it.options.length), "decode part 1: every option is shown");
const em = Exam.markExaminer(decode, decode.examiner.map((p) => ({ which: p.right, reason: p.reasons.find((x) => x.right).text })));
check(em.total === em.max && em.max === 2 * decode.examiner.length, "decode part 2: the right answer and reason score " + em.total + "/" + em.max);
const ew = Exam.markExaminer(decode, decode.examiner.map((p) => ({ which: p.right === "a" ? "b" : "a", reason: p.reasons.find((x) => !x.right).text })));
check(ew.total === 0 && ew.points.every((p) => p.answer), "decode part 2: the wrong answer and reason score 0, and each point shows the right one");
check(Exam.markExaminer(decode, []).total === 0 && Exam.markBullets(decode, []).total === 0, "decode: nothing picked scores 0");
const fill = C1.questions.find((q) => q.id === "C1-R3").activity;
check(Exam.checkGaps(fill, ["0", "!=", "total + price", 'int(input("Price: "))', "total"]).every(Boolean), "fill: the expected answers are accepted");
check(Exam.checkGaps(fill, [" 0 ", "!=", " price+total ", "input('Price')", "total"]).every(Boolean), "fill: spaces and the other order are accepted; input without int() is accepted");
check(Exam.checkGaps(fill, ["1", ">", "total", "price", "price"]).every((x) => !x), "fill: wrong answers are refused");
check(Exam.fillCode(fill, ["0", "!=", "total + price", "input()", "total"]).includes("while price != 0:"), "fill: the completed program puts each answer in its gap");
// EM4: Complete accepts ERL and Python, ignoring spaces and keywords' case, but not text in quotes.
{
  const cA = questions.find((q) => q.id === "B3-R3A").activity, cB = questions.find((q) => q.id === "B3-R3B").activity;
  check(Exam.checkGaps(cA, [">=", "AND", "age"]).every(Boolean) && Exam.checkGaps(cA, [" >= ", "and", " age "]).every(Boolean) && Exam.checkGaps(cA, [">=", "And", "age"]).every(Boolean),
    "Complete: a gap in ERL (AND) or Python (and), with spaces or another case for the keyword, is accepted");
  check(!Exam.gapRight(cA.gaps[2], "Age") && !Exam.gapRight(cA.gaps[0], ">") && !Exam.gapRight(cA.gaps[1], "or"), "Complete: a variable's case still matters, and the named mistakes are refused");
  check(Exam.gapRight(cB.gaps[2], "\"£2\"") && Exam.gapRight(cB.gaps[2], "'£2'") && !Exam.gapRight(cB.gaps[2], "\"£2 \"") && !Exam.gapRight(cB.gaps[2], "£2"),
    "Complete: text in quotes must match exactly (no spaces ignored inside the quotes), and needs its quotes");
  check(/> shuts out 8/.test(Exam.gapWhy(cA.gaps[0], ">")) && /Python writes/.test(Exam.gapWhy(cA.gaps[0], "=>")) && Exam.gapWhy(cA.gaps[0], "<") === cA.gaps[0].why,
    "Complete: a named mistake gets its own feedback line; any other wrong answer the gap's own");
  check(Exam.completeAnswers(cA, false).join() === ">=,AND,age" && Exam.completeAnswers(cA, true).join() === ">=,and,age", "Complete: Show answer fills each gap in the view's language (ERL or Python)");
}
const passRun = { output: "95\n", error: null, inputsLeft: 1 };
check(Exam.runPasses({ inputs: ["30", "45", "20", "0"], spare: ["7"], expectNumbers: [95] }, passRun) &&
  !Exam.runPasses({ inputs: ["0"], spare: ["7"], expectNumbers: [0] }, { output: "0\n", error: null, inputsLeft: 0 }),
  "fill: a test passes when the run stops on the stop value (spare unused) and prints the numbers");
check(Exam.toErl("total = 0\nminutes = int(input(\"Minutes: \"))\nwhile minutes != 0:\n    total = total + minutes\nprint(\"Total:\", total)") ===
  "total = 0\nminutes = input(\"Minutes: \")\nwhile minutes != 0\n    total = total + minutes\nendwhile\nprint(\"Total: \" + str(total))", "ERL view: casts dropped, while/endwhile, print joins with + and str()");
check(Exam.toErl("if a == \"yes\" and b:\n    x = 1\nelif c:\n    x = 2\nelse:\n    x = 3") === "if a == \"yes\" AND b then\n    x = 1\nelseif c then\n    x = 2\nelse\n    x = 3\nendif",
  "ERL view: if/elseif/else/endif and AND");
check(Exam.toErlLine("while minutes != 0:") === "while minutes != 0" && Exam.toErlLine("print(total)") === "print(total)", "ERL view of a single Parsons line");
check(Exam.toErlLine("for i in range(1, 11):") === "for i = 1 to 10" && Exam.toErlLine("for i in range(3):") === "for i = 0 to 2" && Exam.toErlLine("for i in range(n):") === "for i = 0 to n - 1" &&
  Exam.toErlLine("for i in range(1, len(a)):") === "for i = 1 to a.length - 1", "ERL view of a for loop: inclusive ends worked out for numbers (range(1, 11) is 1 to 10, decision 24), \"- 1\" kept for a variable (len(a) is a.length, batch 2)");
// Content batch 2 (B10, B12): ERL's own maths and string forms, outside quoted text.
check(Exam.toErlLine("boxes = eggs // 6") === "boxes = eggs DIV 6" && Exam.toErlLine("if n % 2 == 0:") === "if n MOD 2 == 0 then" && Exam.toErlLine("area = side ** 2") === "area = side ^ 2" &&
  Exam.toErlLine("print(\"50% off\")") === "print(\"50% off\")" && Exam.toErlLine("n = len(word)") === "n = word.length" && Exam.toErlLine("loud = message.upper()") === "loud = message.upper" &&
  Exam.toErlLine("first = name[0:3]") === "first = name.left(3)" && Exam.toErlLine("start = name[:3]") === "start = name.left(3)" && Exam.toErlLine("last = code[-4:]") === "last = code.right(4)" &&
  Exam.toErlLine("mid = word[2:5]") === "mid = word.substring(2, 3)" && Exam.toErlLine("print(temps[i])") === "print(temps[i])",
  "ERL view (batch 2): // is DIV, % is MOD, ** is ^, len(x) is x.length, .upper() is .upper, slices are left/right/substring; quoted text untouched");
check(Exam.toErlLine("for i in range(len(waits) + 1):") === "for i = 0 to waits.length" && Exam.toErlLine("for i in range(n + 1):") === "for i = 0 to n" &&
  Exam.toErlLine("for i in range(len(temps)):") === "for i = 0 to temps.length - 1",
  "ERL view (batch 2, B5): an end of x + 1 is shown as x (one past the end), not x + 1 - 1");
// Decision 37: f-strings in ERL; a for-each loop shown in Python (with the note); a Complete gap that takes text isn't
// wrapped in str().
check(Exam.toErlLine("print(f\"Due in {minutes} minutes\")") === "print(\"Due in \" + str(minutes) + \" minutes\")" &&
  Exam.toErlLine("print(f\"Left over: {sweets % 8}\")") === "print(\"Left over: \" + str(sweets MOD 8))" && Exam.toErlLine("print(\"chef\")") === "print(\"chef\")",
  "ERL view (decision 37): an f-string is text joined with + and str() (expressions converted too); other text untouched");
check(Exam.toErl("for t in temps:\n    if t > 20:\n        print(t)") === "for t in temps:\n    if t > 20:\n        print(t)" && Exam.hasForEach("x = 1\nfor t in temps:\n    print(t)") &&
  !Exam.hasForEach("for i in range(len(temps)):\n    print(temps[i])") && Exam.toErlLine("for size in sizes:") === "for size in sizes:" && Exam.toErlLine("if size >= 9:") === "if size >= 9 then" &&
  Exam.numberedLines("for t in temps:\n    print(t)", false).length === 2 && /no for-each/.test(Exam.FOREACH_NOTE),
  "ERL view (decision 37): code with a for-each loop stays in Python, line for line (no next), and gets the note; range loops are still converted");
check(Exam.fillErl({ code: "print(\"Delayed by\", ____, ____)", gaps: [{ accept: ["minutes"] }, { accept: ["\"minutes\""] }] }) === "print(\"Delayed by \" + str(____) + \" \" + ____)" &&
  Exam.fillErl({ code: "x = ____", gaps: [{ accept: ["0"] }] }) === "x = ____",
  "ERL view (decision 37): a Complete gap that takes text is shown as text (no str() round it), with its space kept");
// Batch 3 (B7): a def with no return value is a procedure in ERL; the end line comes straight after the body.
check(Exam.toErl("def greet(name):\n    print(name)\n\ngreet(\"Ada\")") === "procedure greet(name)\n    print(name)\nendprocedure\n\ngreet(\"Ada\")" &&
  Exam.toErl("def area(l, w):\n    return l * w\n\nprint(area(3, 4))") === "function area(l, w)\n    return l * w\nendfunction\n\nprint(area(3, 4))" &&
  Exam.toErl("def f(x):\n    ____ x * 2") === "function f(x)\n    ____ x * 2\nendfunction",
  "ERL view (batch 3): procedure … endprocedure when nothing is returned, function … endfunction when it is (a gap where the return goes counts); end lines before a blank line");
// Decision 38: where the question says what it asks for, every def is shown as that, whatever the body does.
check(Exam.toErl("def area(l, w):\n    print(l * w)", "function") === "function area(l, w)\n    print(l * w)\nendfunction" &&
  Exam.toErl("def greet(n):\n    return \"Hi \" + n", "procedure") === "procedure greet(n)\n    return \"Hi \" + n\nendprocedure" &&
  Exam.toErlLine("def timer(minutes):", "procedure") === "procedure timer(minutes)" && Exam.toErlLine("def timer(minutes):") === "function timer(minutes)" &&
  Exam.numberedLines("def f(a):\n    print(a)", false, "function")[2].text === "endfunction" &&
  Exam.fillErl({ code: "def f(____):\n    print(x)", gaps: [{ accept: ["x"] }] }, "function").startsWith("function f(____)"),
  "ERL view (decision 38): with the question's kind, a function that prints is still function … endfunction, and a procedure question shows procedure");
// Batch 4: ERL's 2D index and random(); Python file code shown in Python with a note; casts kept where a question says so.
check(Exam.toErlLine("total = total + rain[2][day]") === "total = total + rain[2, day]" && Exam.toErlLine("dice = random.randint(1, 6)") === "dice = random(1, 6)" &&
  /^\/\/ import random/.test(Exam.toErlLine("import random")) && Exam.toErlLine("f = open(\"g.txt\", \"r\")") === "f = open(\"g.txt\", \"r\")" &&
  Exam.pythonOnlyNote("f = open(\"g.txt\", \"r\")\nprint(f.readline())") === Exam.FILE_NOTE && Exam.pythonOnlyNote("myFile = open(\"g.txt\")\nx = myFile.readLine()") === "" &&
  Exam.toErlLine("x = int(input(\"N: \"))") === "x = input(\"N: \")" && Exam.toErlLine("x = int(input(\"N: \"))", { keepCasts: true }) === "x = int(input(\"N: \"))",
  "ERL view (batch 4): g[i][j] is g[i, j]; random.randint is random; import random is a comment; Python file code stays Python (with its note, not for hand-written ERL); keepCasts keeps int() round input()");
check(questions.filter((q) => q.id.startsWith("B7-")).every((q) => q.subprogram === "function" || q.subprogram === "procedure") &&
  ["B7-R1C", "B7-R2B", "B7-R3C", "B7-Q3"].every((id) => questions.find((q) => q.id === id).subprogram === "procedure"),
  "B7 (decision 38): every question says whether it asks for a function or a procedure (R1C, R2B, R3C and Q3 are procedures)");
const att = [
  { questionId: "C1-Q1", rung: 5, attempt: 1, first: true, total: 3, max: 6, recorded: true },
  { questionId: "C1-Q1", rung: 5, attempt: 2, first: false, total: 6, max: 6, recorded: true },
  { questionId: "C1-Q2", rung: 5, attempt: 1, first: true, total: 5, max: 6, recorded: true },
];
const sc = Exam.scoreSummary(att);
check(sc.length === 2 && sc[0].first.total === 3 && sc[0].best.total === 6 && sc[1].first.total === 5 && sc[1].best.total === 5, "My exam scores: first-attempt and best score per question");
// Rung 1 is two parts (step 1: 4 points, step 2: 6 points), added up.
const r1 = Exam.scoreSummary([
  { questionId: "C1-R1", rung: 1, step: 1, total: 2, max: 4, first: true, recorded: true },
  { questionId: "C1-R1", rung: 1, step: 2, total: 6, max: 6, first: true, recorded: true },
  { questionId: "C1-R1", rung: 1, step: 1, total: 4, max: 4, first: false, recorded: true },
]);
check(r1.length === 1 && r1[0].first.total === 8 && r1[0].first.max === 10 && r1[0].best.total === 10, "My exam scores: rung 1's two parts add up (first 8/10, best 10/10)");
const r4 = Exam.scoreSummary([{ questionId: "C1-R4", rung: 4, step: 1, stepsTotal: 4, total: 1, max: 1, recorded: true }, { questionId: "C1-R4", rung: 4, step: 2, stepsTotal: 4, total: 0, max: 1, recorded: true }]);
check(r4[0].first.total === 1 && r4[0].first.max === 4, "My exam scores: rung 4 still counts out of every step (1/4)");
// The landing page's card (decision 21), with EM4's variants: any variant of a rung counts as trying it.
const fresh = Exam.packProgress(C1, []);
check(fresh.reached === 0 && !fresh.started && fresh.first === null && fresh.next === "#pack/C1/decode", "landing: a new student hasn't started; Start goes to rung 1");
const some = Exam.packProgress(C1, [
  { questionId: "C1-R1", rung: 1, step: 1, total: 4, max: 4, recorded: true },
  { questionId: "C1-Q0", rung: 2, total: 1, max: 1, recorded: true },
  { questionId: "C1-Q0", rung: 3, total: 5, max: 5, recorded: true }, // an EM1 record: rung 3 was the café then, so it doesn't count
]);
check(some.tried === 2 && some.reached === 0 && some.started && some.next === "#pack/C1/fill",
  "landing: rung tried 2, no rung passed yet (EM5: reached is the highest rung passed); EM1b's Continue goes to the first rung not tried (records from before EM1b's contexts don't count)");
const viaB = Exam.packProgress(C1, [{ questionId: "C1-R1B", rung: 1, step: 1, total: 4, max: 4, recorded: true }, { questionId: "C1-R2C", rung: 2, total: 1, max: 1, recorded: true }]);
check(viaB.tried === 2 && viaB.next === "#pack/C1/fill", "landing: variants B and C count for the rung tried (decision 26)");
const all = Exam.packProgress(C1, [
  ...[1, 2, 3, 4].map((n) => ({ questionId: Exam.questionsAt(C1, n)[0].id, rung: n, total: 1, max: 1, recorded: true })),
  { questionId: "C1-Q1", rung: 5, first: true, total: 3, max: 6, recorded: true },
  { questionId: "C1-Q1", rung: 5, first: false, total: 6, max: 6, recorded: true },
  { questionId: "C1-Q2", rung: 5, first: true, total: 5, max: 6, recorded: false },
]);
check(all.tried === 5 && all.first.total === 3 && all.first.max === 6 && all.best.total === 6 && all.fullTried === 1 && all.fullCount === 4 && all.next === "#q/C1-Q2",
  "landing: rung 5 reached, first 3/6 and best 6/6 on the one full question recorded; Continue goes to the first not tried");
const B3 = data.packs.find((p) => p.id === "B3");
check(Exam.packProgress(B3, []).next === "#pack/B3/spot" && Exam.packProgress(B3, [{ questionId: "B3-R1A", rung: 1, step: 1, total: 3, max: 3, recorded: true }]).next === "#pack/B3/read",
  "a block pack's rungs have their own addresses (spot, read, complete, fix, write)");
check(Exam.rungName(B3, 2) === "Read the ERL" && Exam.rungName(C1, 2) === "Put in order" && Exam.rungNameOf(data.packs, "B3", 4) === "Fix" && Exam.rungNameOf(data.packs, "gone", 4) === "One bullet at a time" &&
  Exam.RUNG_SETS.block.map((r) => r.ui).join() === "decode,read,fill,fix,full", "rung names come from the pack's kind (block: Spot it, Read the ERL, Complete, Fix, Write)");
// Variants (decision 32): the least done, in A, B, C order; records keep the variant's question id.
{
  const visits = {};
  const order = [];
  for (let k = 0; k < 4; k++) { const v = Exam.pickVariant(C1, 1, [], visits); order.push(v.variant); visits[v.id] = (visits[v.id] || 0) + 1; }
  check(order.join() === "A,B,C,A", "variants: A first, then B when the rung is redone, then C, then A again (" + order.join() + ")");
  check(Exam.pickVariant(C1, 1, [{ questionId: "C1-R1", rung: 1, step: 1, recorded: true }], {}).id === "C1-R1B" && Exam.pickVariant(C1, 3, [{ questionId: "C1-R3", rung: 3, recorded: true }], { "C1-R3B": 2 }).id === "C1-R3C",
    "variants: an existing C1 record (variant A, from before EM4) counts as done, so redoing the rung gives variant B; the least done wins");
  check(Exam.pickVariant(C1, 1, [{ questionId: "C1-R1", rung: 1, recorded: false }], {}).id === "C1-R1", "variants: a try that wasn't recorded (after Show answer) doesn't count, but this browser's visit does");
  const pool = (recs, vis) => Exam.poolShown(C1, recs, vis).map((q) => q.id).join();
  check(pool([], {}) === "C1-Q1,C1-Q2,C1-Q3,C1-Q4" && pool([{ questionId: "C1-Q1", rung: 5, recorded: true }, { questionId: "C1-Q2", rung: 5, recorded: true }], {}) === "C1-Q3,C1-Q4" &&
    pool([], { "C1-Q1": 2, "C1-Q2": 1, "C1-Q3": 1, "C1-Q4": 1 }) === "C1-Q2,C1-Q3,C1-Q4" && pool([], { "C1-Q1": 1, "C1-Q2": 1, "C1-Q3": 1, "C1-Q4": 1 }) === "C1-Q1,C1-Q2,C1-Q3,C1-Q4",
    "rung 5 pool: each visit shows the questions done least (Concert tickets and Mini golf for a student who has done the other two)");
  check(Exam.doneCount(C1.questions.find((q) => q.id === "C1-R1"), [{ questionId: "C1-R1", rung: 2, recorded: true }], {}) === 0, "variants: a record on another rung doesn't count");
}
// Pack status (decision 32): drafts hidden from students and from everything that counts; shown in the teacher's Preview.
// Decision 34 approved B3 and decision 35 batch 1 (B1, B2, B4, B6, B8), so every pack is live; a draft is tried here by
// making B3 one again.
{
  const liveIds = Exam.livePacks(data.packs).map((p) => p.id);
  check(B3.status === "live" && C1.status === "live" && ["C1", "B1", "B2", "B4", "B6", "B8", "B3"].every((id) => liveIds.includes(id)),
    "status: C1, B3 (decision 34) and batch 1's B1, B2, B4, B6 and B8 (decision 35) are live (" + liveIds.join(", ") + ")");
  const withDraft = data.packs.map((p) => (p.id === "B3" ? Object.assign({}, p, { status: "draft" }) : p));
  check(!Exam.livePacks(withDraft).some((p) => p.id === "B3") && Exam.assignableQuestions(withDraft).every((x) => x.packId !== "B3") &&
    Exam.itemParts(withDraft, "B3-R1A").length === 0 && Exam.rungOfQuestion(withDraft, "B3-Q1") === 0,
    "a draft pack's questions can't be set as assignments or counted as homework");
  const asg = Exam.assignableQuestions(data.packs);
  check(asg.filter((x) => x.packId === "C1").length === 16 && asg.filter((x) => x.packId === "B3").length === 16 && asg.find((x) => x.id === "C1-R1B").label === "Exam level 1: Decode – Car park (version B)" &&
    asg.find((x) => x.id === "B3-R4C").label === "Exam level 4: Fix – Parcel delivery (version C)" && asg.find((x) => x.id === "B3-Q1").label === "Write – Ride height" && Exam.itemParts(data.packs, "B3-R4C").length === 1,
    "assignments: every variant of a live pack can be set, labelled with its version and its exam level name");
  const examSrc0 = fs.readFileSync(path.join(ROOT, "exam.js"), "utf8");
  const page0 = examSrc0.slice(examSrc0.indexOf("// ===================== Browser page"));
  check(/const visiblePacks = \(\) => \(preview \? data\.packs\.filter\(\(p\) => p\.id === previewId\) : X\.livePacks\(data\.packs\)\)/.test(page0) &&
    /\(m = \/\^#pack\\\/\(\[\\w-\]\+\)\\\/\(\[a-z\]\+\)/.test(page0) && /visiblePack\(m\[1\]\)\) showRungKey/.test(page0) && /visiblePack\(packOf\(q5\.id\)\.id\)/.test(page0),
    "exam.js: students only see (and can only open, by any address) live packs; the Preview sees the pack previewed");
  check(/const preview = !!previewId && typeof previewAllowed === "function" && previewAllowed\(self\)/.test(page0) && /if \(preview\) \{ stopRecording\(Store\);/.test(page0) &&
    /const persist = \(\) => \{ if \(preview\) return;/.test(page0) && /const BE = !preview && self\.Backend/.test(page0) && /preview \? \{ tutorialSeen: true \} : Store\.readJson\(KEY\)/.test(page0),
    "exam.js Preview: only inside teacher.html; nothing written to this browser (persist, Store's writes stopped) or sent (no backend); nothing read from earlier visits");
  const ap = require(path.join(ROOT, "app.js"));
  const store = {}; for (const n of ap.RECORDING_FUNCTIONS) store[n] = () => { throw new Error("wrote " + n); };
  ap.stopRecording(store);
  const stopped = ap.RECORDING_FUNCTIONS.every((n) => { try { store[n]("s", {}); return true; } catch (e) { return false; } });
  check(stopped && !ap.previewAllowed({ parent: null, location: {} }) &&
    ap.previewAllowed({ parent: { location: { pathname: "/teacher.html" } } }) && !ap.previewAllowed({ parent: { location: { pathname: "/app.html" } } }),
    "Preview's guards (app.js): every Store write is stopped, and a preview only runs inside teacher.html");
  const th = fs.readFileSync(path.join(ROOT, "teacher.html"), "utf8"), tj = fs.readFileSync(path.join(ROOT, "teacher.js"), "utf8");
  check(/id="ex-preview-list"/.test(th) && /<h3 id="ex-preview-h">Preview<\/h3>/.test(th) && /src="exam\.html\?preview=' \+ encodeURIComponent\(id\)/.test(tj) &&
    /const packs = exPacks\(\)\.filter\(\(p\) => !EX\.isLive\(p\)\)\.concat\(exPacks\(\)\.filter\(\(p\) => EX\.isLive\(p\)\)\)/.test(tj) && /Draft<\/span>/.test(tj) && /Live<\/span>/.test(tj),
    "teacher view: a Preview list on the Exam Mode page of every pack, drafts first then live, each labelled with its status and opening exam.html?preview=<pack> in a frame");
  check(/const packs = deps\.ExamMode\.livePacks\(deps\.data\.packs\)/.test(fs.readFileSync(path.join(ROOT, "supabase", "functions", "_shared", "exam-server.js"), "utf8")) &&
    /const g = exGrouped\(exLivePacks\(\)\.map\(\(p\) => p\.id\)\);/.test(tj) && /TD\.examExportCsv\(data, exLivePacks\(\), EX, HW\)/.test(tj),
    "the teacher's numbers (overview, Reports, export) count live packs only");
}
// Homework (decision 30): one task per rung for a block pack too (rung 1 when both parts are done, rungs 2-4 one record).
{
  const Homework = require(path.join(ROOT, "homework.js"));
  const packs = data.packs.map((p) => (p.id === "B3" ? Object.assign({}, p, { status: "live" }) : p)); // as it will be once approved
  const partsOf = (qid) => Exam.itemParts(packs, qid).length;
  const hw = { created_at: "2026-11-01T09:00:00Z", due_on: "2026-12-31", units: ["exam-mode"], task_count: 10 };
  const at = (m) => "2026-11-20T10:" + String(m).padStart(2, "0") + ":00Z";
  const recs = [
    { questionId: "B3-R1A", rung: 1, step: 1, at: at(1), total: 3 }, { questionId: "B3-R1A", rung: 1, step: 2, at: at(2), total: 4 },
    { questionId: "B3-R2A", rung: 2, at: at(3), total: 2 }, { questionId: "B3-R3A", rung: 3, at: at(4), total: 3 },
    { questionId: "B3-R4A", rung: 4, at: at(5), total: 1 }, { questionId: "B3-R4A", rung: 4, at: at(6), total: 1 }, // a retry, no better: no new task
    { questionId: "B3-Q1", rung: 5, at: at(7), total: 4 },
  ];
  const t = Homework.examTasks(hw, recs, partsOf);
  check(partsOf("B3-R1A") === 2 && partsOf("B3-R2A") === 1 && partsOf("B3-R4A") === 1 && partsOf("B3-R4C") === 1 && partsOf("C1-R4B") === 4,
    "homework: a block pack's rung 1 has 2 parts and its other rungs 1 (Fix is one check, even with two errors); C1's rung 4 variants have their steps");
  check(t.counted.length === 5 && Homework.examTasks(hw, recs.slice(0, 1), partsOf).counted.length === 0 && Homework.examTasks(hw, recs.concat([{ questionId: "B3-R4A", rung: 4, at: at(8), total: 2 }]), partsOf).counted.length === 6,
    "homework: one task per rung for a block pack (5: both parts of rung 1, rungs 2, 3, 4 and a full question; half of rung 1 isn't one; a better retry counts again)");
}
check(Exam.TUTORIAL.length === 4 && ["blocks", "marks", "riders", "rungs"].every((id) => Exam.TUTORIAL.some((t) => t.id === id && t.title && t.html)) &&
  /<strong>marks<\/strong>/.test(Exam.TUTORIAL.find((t) => t.id === "marks").html) && !/mark point/i.test(Exam.TUTORIAL.map((t) => t.html).join(" ")) && /You must use either/.test(Exam.TUTORIAL.find((t) => t.id === "riders").html) &&
  /Read the ERL/.test(Exam.TUTORIAL.find((t) => t.id === "rungs").html),
  "tutorial: building blocks, bullets becoming marks, riders, and how an exam set works (both kinds)");
check(Exam.NOTE_TEXT.int === "Your answer would get the marks in the exam. In real Python, add int() around input().", "the int() note's wording (decision 3)");
// EM1c: the page names blocks only by their display title, in the plain-job-first layout with its exact labels.
const examSrc = fs.readFileSync(path.join(ROOT, "exam.js"), "utf8");
const pageSrc = examSrc.slice(examSrc.indexOf("// ===================== Browser page"));
check(!/\.cue\b/.test(pageSrc) && !/blockById\[[^\]]+\]\.name\b|\bb\.name\b/.test(pageSrc) && !/esc\((pack|p)\.title\)/.test(pageSrc),
  "exam.js: no block is shown by its old cue phrase or name, and no pack by its planning title (display titles only)");
check(["In the question you\\'ll see:", "What to write:", "Exam term:", "Common mistake:", "In OCR Exam Reference Language:", ">Show ERL<", "Hide ERL"].every((l) => pageSrc.includes(l)) &&
  /class="em-erl" hidden/.test(pageSrc) && /aria-expanded="false" aria-controls="erl-/.test(pageSrc),
  "exam.js: the block layout's labels, word for word, and the ERL under the Python, collapsed behind Show ERL");
// Decision 24: rung 1 feedback quotes the current question's bullet after the block title (not the block's general
// example), so every mark point in rung 1 must have its bullet: the bullet-to-code item with that point.
check(/const blockName = \(pointId\) => blockWithBullet\(pointOf\(pointId\)\.block, bulletFor\(pointId\)\)/.test(pageSrc) &&
  /const bulletFor = \(pointId\) => q\.bullets\[d\.bulletToCode\.findIndex\(\(item\) => item\.point === pointId\)\]/.test(pageSrc) &&
  /blockTitle\(id\) \+ " – " \+ quoted\(String\(bullet\)/.test(pageSrc) && !/questionExamples\[0\]/.test(pageSrc),
  "rung 1 feedback names each block by its title and the current question's bullet (decision 24), not the block's general example");
check(/data-block-example=\\"B8\\"/.test(examSrc) && /title saying what the code does/.test(Exam.TUTORIAL[0].html) && !/cue phrase/i.test(Exam.TUTORIAL.map((t) => t.html).join(" ")),
  "tutorial screen 1: the layout in a sentence or two, with B8 as the example (no cue-phrase wording)");
// EM4: every rung of a block pack follows decision 27 (Try again, Show answer, Next after the first check; Next on a
// wrong check fills the answer in, then moves on), and Read the ERL and Fix record one attempt with a point per item or mark.
check(["rd-", "fx-"].every((p) => new RegExp('actionsHtml\\(S\\.st, \\{ prefix: "' + p + '"').test(pageSrc)) &&
  /on\("rd-next", \(\) => \{ if \(X\.nextFillsIn\(S\.st\)\) \{ S\.answers = rightAnswers\(\); S\.filled = true; \} go\(nextAfter\(2\)\); \}\)/.test(pageSrc) &&
  /on\("fx-next", \(\) => \{ if \(X\.nextFillsIn\(S\.st\)\) \{ putRight\(\); S\.filled = true; \} go\(nextAfter\(4\)\); \}\)/.test(pageSrc) &&
  /record\(\{ questionId: q\.id, rung: 2, total: S\.result\.total/.test(pageSrc) && /record\(\{ questionId: q\.id, rung: 4, total: S\.result\.total/.test(pageSrc) &&
  /markShown\(q\.id, 2, null\)/.test(pageSrc) && /markShown\(q\.id, 4, null\)/.test(pageSrc) && /rule: "passes_tests", tests: act\.tests/.test(pageSrc),
  "exam.js: Read the ERL and Fix have decision 27's buttons; Next after a wrong check puts the answer in and moves on; one record each; Fix marks corrections with the marker's tests");
{
  const readSrc = pageSrc.slice(pageSrc.indexOf("function showRead("), pageSrc.indexOf("function showFix("));
  check(readSrc.length > 100 && !/langToggleHtml|sayItSimplyHtml/.test(readSrc) && /numberedHtml\(act\.code, false(, (q\.subprogram|X\.erlOpts\(q\)))?\)/.test(readSrc),
    "exam.js: Read the ERL shows the code in ERL only, numbered, with no \"Show in Python\" or \"Say it simply\" (a reading rung)");
}
// EM3: where the new pieces live (tests/backend-client.js checks their rules; the browser checks were run by hand).
{
  const th = fs.readFileSync(path.join(ROOT, "teacher.html"), "utf8"), tj = fs.readFileSync(path.join(ROOT, "teacher.js"), "utf8");
  const eh = fs.readFileSync(path.join(ROOT, "exam.html"), "utf8"), hj = fs.readFileSync(path.join(ROOT, "home.js"), "utf8");
  check(/<a href="#leaderboard" data-section="leaderboard" id="exam-board-link" hidden>Exam leaderboard<\/a>/.test(eh) && /BE\.examLeaderboard\(\)/.test(pageSrc),
    "Exam Mode's navigation has \"Exam leaderboard\" (backend mode), from student-api exam_leaderboard");
  check(/id="mc-exam-link" class="small" hidden>Exam Mode mistakes are on the <a href="#exam">Exam Mode page<\/a>\./.test(th) &&
    /\$\("mc-exam-link"\)\.hidden = !\(tb && currentClass\(\) && switchOf\(currentClass\(\)\)\.on\)/.test(tj),
    "Misconceptions page: \"Exam Mode mistakes are on the Exam Mode page\", hidden when the class has Exam Mode off");
  check(["id=\"lb-exam\"", "id=\"ex-board\"", "id=\"rp-exam\"", "id=\"export-exam\"", "id=\"as-exam-q\"", "id=\"as-exam-add\""].every((s) => th.includes(s)) &&
    /data-hw-unit="' \+ HW\.EXAM_SECTION \+ '"/.test(tj) && /TD\.examExportCsv\(data, exLivePacks\(\), EX, HW\)/.test(tj),
    "teacher view: the Exam boards (Leaderboards and Exam Mode pages), the Reports section and export, the assignment picker, and Exam Mode in the homework form");
  // EM3b (decision 29): every way into an assignment (the home card, the "new assignment" reminder) is its page,
  // practice.html?assignment=, which lists the Exam Mode questions with the tasks, links each to exam.html#asg/<a>/<q>,
  // and counts them towards completion; Exam Mode comes back to that page.
  const aj = fs.readFileSync(path.join(ROOT, "app.js"), "utf8"), ph = fs.readFileSync(path.join(ROOT, "practice.html"), "utf8");
  check(/href="practice\.html\?assignment=' \+ encodeURIComponent\(a\.id\)/.test(hj) && !/exam\.html#asg/.test(hj) && /X\.examDoneIds\(examPacks, a, /.test(hj) &&
    /<script src="exam\.js"><\/script>\s*<script src="app\.js"><\/script>/.test(ph) && /const examHref = \(qid\) => "exam\.html#asg\/" \+ encodeURIComponent\(assignment\.id\) \+ "\/" \+ encodeURIComponent\(qid\)/.test(aj) &&
    /const assignmentIsComplete = \(\) => assignmentComplete\(assignmentTasks\.map\(\(x\) => x\.id\), work\.tried, examProgress\(\)\)/.test(aj) &&
    /asgCtx \? \{ assignmentId: asgCtx\.id \} : \{\}/.test(pageSrc) && /const assignmentHref = \(aid\) => "practice\.html\?assignment=" \+ encodeURIComponent\(aid\)/.test(pageSrc),
    "assignments (EM3b): the card opens the assignment page, which links each Exam Mode question to exam.html#asg/<assignment>/<question> (its tries carry the assignment's id) and counts it towards completion; Exam Mode comes back to it");
  check(/loadJson\(self\.ExamMode\.DATA_URL, \{ cache: "no-cache" \}\)/.test(aj) && /resolveAssignmentTasks\(\);\s*if \(!assignment \|\| !assignmentOrder\.length\)/.test(aj) && /renderExamOnly\(\)/.test(aj),
    "assignment page (EM3b): an assignment with only Exam Mode questions lists them, rather than saying it has no tasks");
}
const tile = fs.readFileSync(path.join(ROOT, "app.html"), "utf8");
check(/href="exam\.html"[^>]*class="menu-link"|class="menu-link"[^>]*href="exam\.html"/.test(tile) && !/id="exam-tile"/.test(tile),
  "app.html: the Exam Mode button in the student menu, and no banner (decision 21)");
const worker = fs.readFileSync(path.join(ROOT, "worker.js"), "utf8");
check(/fetch\("exam_marker\.py"\)/.test(worker) && /msg\.type === "mark"/.test(worker) && /type: "marked"/.test(worker), "worker.js: loads exam_marker.py after harness.py and answers mark messages");
// EM2: backend mode, as the other student pages (store, config, backend-rows, backend), and the class switch.
const html = fs.readFileSync(path.join(ROOT, "exam.html"), "utf8");
check(/<script src="store\.js"><\/script>\s*<script src="config\.js"><\/script>\s*<script src="backend-rows\.js"><\/script>\s*<script src="backend\.js"><\/script>/.test(html) &&
  /const examOff = !!\(BE && Store\.examMode\(student\.id\) === false && !examHomework\)/.test(pageSrc) && /Exam Mode isn't switched on for your class\. Ask your teacher\./.test(pageSrc) &&
  /if \(\(m = \/\^#asg\\\/.*showAssignment\(m\[1\], m\[2\]\)[^\n]*\n\s*if \(examOff\)/.test(pageSrc),
  "exam.html: backend mode as the other student pages; a class with Exam Mode switched off sees \"Exam Mode isn't switched on for your class. Ask your teacher.\" (except an assignment's question, EM3, and while it has open Exam Mode homework, EM3b)");
// The rows the page sends are the rows the server takes (exam-server.js checkRows), for every kind of record it makes.
const ES = require(path.join(ROOT, "supabase", "functions", "_shared", "exam-server.js"));
const recs = [
  { id: "x-a1-aaaaaa", at: "2026-11-27T10:00:00.000Z", questionId: "C1-R1", rung: 1, step: 1, attempt: 1, first: true, max: 4, help: true, notes: [], pasteFlag: false,
    points: ["bullet1", "bullet2", "bullet3", "bullet4"].map((id, i) => ({ id, awarded: i ? 1 : 0, how: "auto" })) },
  { id: "x-a2-aaaaaa", at: "2026-11-27T10:01:00.000Z", questionId: "C1-Q0", rung: 2, attempt: 1, first: true, max: 1, points: [{ id: "skeleton", awarded: 0, how: "auto" }], notes: [] },
  { id: "x-a3-aaaaaa", at: "2026-11-27T10:02:00.000Z", questionId: "C1-R3", rung: 3, attempt: 2, first: false, max: 6,
    points: ["gap1", "gap2", "gap3", "gap4", "gap5", "runs"].map((id) => ({ id, awarded: 1, how: "auto" })), notes: [] },
  { id: "x-a4-aaaaaa", at: "2026-11-27T10:03:00.000Z", questionId: "C1-R4", rung: 4, step: 3, stepsTotal: 4, attempt: 1, first: true, max: 1, points: [{ id: "step3", awarded: 1, how: "auto" }], notes: ["int"] },
  { id: "x-a5-aaaaaa", at: "2026-11-27T10:04:00.000Z", questionId: "C1-Q2", rung: 5, attempt: 1, first: true, max: 6, pasteFlag: true, notes: ["quotes-fixed", Exam.ALWAYS_TRUE_NOTE],
    points: [{ id: "BP1", awarded: 1, how: "auto" }, { id: "BP2", awarded: 0, how: "auto" }, { id: "BP3", awarded: null, how: "unsure" }, { id: "BP4", awarded: 1, how: "self" },
      { id: "BP5", awarded: 1, how: "auto" }, { id: "BP6", awarded: 0, how: "self" }] },
  // EM4: a block pack's Read the ERL (a point per item) and Fix with two errors (line and fix marks), no step.
  { id: "x-a6-aaaaaa", at: "2026-11-27T10:05:00.000Z", questionId: "B3-R2A", rung: 2, attempt: 1, first: true, max: 3, points: ["item1", "item2", "item3"].map((id, i) => ({ id, awarded: i ? 1 : 0, how: "auto" })), notes: [] },
  { id: "x-a7-aaaaaa", at: "2026-11-27T10:06:00.000Z", questionId: "B3-R4C", rung: 4, attempt: 1, first: true, max: 4, points: ["line1", "fix1", "line2", "fix2"].map((id, i) => ({ id, awarded: i % 2, how: "auto" })), notes: [] },
];
const sent = recs.map((r) => Exam.toServerRow(r, r.questionId.slice(0, 2), "print('x')"));
const took = ES.checkRows(sent);
check(took.ok.length === recs.length && !took.rejected.length && sent[4].total === 3 && sent[4].auto_total === 2 && sent[4].auto_max === 3 && sent[4].points[2].status === "self" &&
  sent[4].points[2].awarded === null && sent[2].student_code === undefined && sent[0].student_code === "print('x')" && sent[4].notes.includes("always-true-condition") && sent[6].step === null,
  "the rows exam.js sends (every rung, a part, a step, a self-check, an unchecked point, and EM4's Read the ERL and Fix) are all taken by the server's checks; code only when marks were lost");
const back = sent.map((r) => Exam.fromServerRow(Object.assign({}, r, { timestamp: r.timestamp.replace("Z", "+00:00") }), Exam.stepsTotalOf(data.packs, r.question_id)));
check(JSON.stringify(Exam.scoreSummary(back)) === JSON.stringify(Exam.scoreSummary(recs.map((r) => Object.assign({ recorded: true, total: r.points.reduce((s, p) => s + (p.awarded || 0), 0) }, r)))) &&
  back[4].points.map((p) => p.how).join() === "auto,auto,unsure,self,auto,self" && back.every((r) => r.queued && r.recorded) &&
  Exam.mergeRecords([recs[0]], back).length === recs.length && Exam.mergeRecords(back, back).length === recs.length,
  "a row from the server becomes the same record again (the same My exam scores; unchecked points stay \"check yourself\"); merging keeps one of each");
check(Exam.stepsTotalOf(data.packs, "C1-R4") === 4 && Exam.stepsTotalOf(data.packs, "C1-R4C") === 4 && Exam.stepsTotalOf(data.packs, "B3-R4C") === null && Exam.stepsTotalOf(data.packs, "C1-Q1") === null,
  "stepsTotalOf: every C1 rung 4 variant has its steps; a block pack's Fix has none");
// EM3 section 6 (decision 27): get it wrong and move on.
{
  let st = Exam.freshStep();
  const before = { next: Exam.nextEnabled(st), recorded: Exam.stepRecorded(st) };
  st = Exam.afterCheck(st, false);
  const wrongFirst = { next: Exam.nextEnabled(st), fills: Exam.nextFillsIn(st), first: st.firstOk, look: Exam.needsAnotherLook(st) };
  st = Exam.afterCheck(st, true);
  const rightSecond = { first: st.firstOk, note: Exam.triesNote(st), fills: Exam.nextFillsIn(st), recorded: Exam.stepRecorded(st) };
  const shown = Exam.afterShow(Exam.afterCheck(Exam.freshStep(), false));
  const practice = Object.assign(Exam.freshStep(), { practice: true });
  check(before.next === false && before.recorded && wrongFirst.next && wrongFirst.fills && wrongFirst.first === false && wrongFirst.look &&
    rightSecond.first === false && rightSecond.note === "Correct on try 2" && !rightSecond.fills && rightSecond.recorded,
    "rungs 1-4: Next is off until the first check; a wrong first check stays wrong (Next fills the answer in), and a later right one shows \"Correct on try 2\"");
  check(!Exam.stepRecorded(shown) && shown.ok && Exam.triesNote(shown) === "" && Exam.needsAnotherLook(shown) && !Exam.stepRecorded(practice) && !Exam.stepRecorded(Exam.freshStep(true)) &&
    !Exam.needsAnotherLook(Exam.afterCheck(Exam.freshStep(), true)),
    "rungs 1-4: after Show answer (now or on an earlier visit), and in practice from the summary, tries aren't recorded; the summary lists steps shown or wrong first time");
  const ids = [Exam.shownId("C1-R1", 1, 2), Exam.shownId("C1-Q0", 2, null), Exam.shownId("C1-R4", 4, 3), Exam.shownId("B3-R4C", 4, null)];
  check(ids.join() === "C1-R1-r1-s2,C1-Q0-r2,C1-R4-r4-s3,B3-R4C-r4" && ids.every((x) => /^[A-Za-z0-9-]{1,40}$/.test(x)),
    "Show answer's exam_model_seen names the question, rung and step (" + ids.join(", ") + "), within the existing id pattern: no database change");
  check(Exam.addedLines("total = 0\nx = 1", "total = 0\nx = 1\ntotal = total + x").join() === "total = total + x" && Exam.addedLines("", "a = 1").join() === "a = 1",
    "rung 4's feedback names the lines a step adds (what to write)");
}
// A Show answer on one rung 4 step doesn't stop the next steps being saved (the server's model-answer rule is the whole
// question's), and the page doesn't send tries at a shown step (stepRecorded above).
{
  const ES2 = require(path.join(ROOT, "supabase", "functions", "_shared", "exam-server.js"));
  const rows = [], events = [{ student_id: "s1", record_type: "exam_model_seen", task_id: Exam.shownId("C1-R4", 4, 2), timestamp: "2026-11-27T10:00:00.000Z" }];
  const fake = { from: (t) => { const q = { f: [], select() { return q; }, eq(c, v) { q.f.push([c, v]); return q; }, in() { return q; }, order() { return q; }, range() { return q; }, maybeSingle() { return q; },
    upsert(rs) { rows.push(...rs); q.up = rs; return q; },
    then(res) { return Promise.resolve(q.up ? { data: q.up, error: null } : { data: (t === "events" ? events : []).filter((r) => q.f.every(([c, v]) => r[c] === v)), error: null }).then(res); } }; return q; } };
  pendingChecks++;
  const later = Exam.toServerRow({ id: "x-step3-abcdef", at: "2026-11-27T10:05:00.000Z", questionId: "C1-R4", rung: 4, step: 3, attempt: 1, first: true, max: 1, points: [{ id: "step3", awarded: 1, how: "auto" }] }, "C1");
  ES2.addAttempts(fake, "s1", [later], {}).then((r) => {
    check(r.saved === 1 && r.rejected.length === 0, "a step shown on rung 4 doesn't stop the server saving the next step's attempt");
    finish();
  });
}
check(Exam.examModeOn("gcse", null) && !Exam.examModeOn("ks3", null) && !Exam.examModeOn("a-level", null) && Exam.examModeOn(null, null) &&
  Exam.examModeOn("ks3", true) && !Exam.examModeOn("gcse", false),
  "the class switch: null follows the stage (on for GCSE, off for KS3 and A-level); a teacher's true or false wins");
const css = fs.readFileSync(path.join(ROOT, "styles.css"), "utf8");
check((css.match(/--exam:/g) || []).length === 3 && (css.match(/--on-exam:/g) || []).length === 3 && (css.match(/--exam-ink:/g) || []).length === 3,
  "styles.css: the Exam Mode accent tokens are in all three theme blocks");
// ---------- EM5: passing rungs, secured scores, nudges, the "not done yet" warning, mixed sets ----------
console.log("EM5: progress, revisiting, mixed sets and warnings");
{
  const Sec = require(path.join(ROOT, "secured.js"));
  const HW = require(path.join(ROOT, "homework.js"));
  const Curr = require(path.join(ROOT, "curriculum.js"));
  const P = (id) => data.packs.find((p) => p.id === id);
  const B2 = P("B2"), C1p = P("C1");
  let t0 = Date.parse("2026-11-02T09:00:00Z");
  const R = (qid, rung, total, max, o) => Object.assign({ id: "x-" + (t0 += 60000).toString(36), at: new Date(t0).toISOString(), questionId: qid, rung, total, max, recorded: true, first: false }, o || {});
  // ----- 1. Passing an exam level 1-4: 100% on an attempt, or moved on after 3 attempts (help as half, paste flags left out) -----
  const v = (n) => "v-t" + n;
  const lv = (stat) => Exam.rungStatus(B2, 2, stat);
  const A = (qid, total, visit, o) => R(qid, 2, total, 3, Object.assign({ visit: v(visit) }, o || {}));
  const three = [A("B2-R2A", 3, 1), A("B2-R2B", 2, 2), A("B2-R2C", 3, 3)]; // 100% on the first attempt: passed (the rest is practice)
  check(lv(three).passed && lv(three).outcome === "passed" && !lv(three).movedOn && lv(three).finished && lv([A("B2-R2A", 3, 101)]).passed && lv([A("B2-R2A", 3, 101)]).attemptsLeft === 0 &&
    Exam.rungStatusText(lv(three)) === "Passed" && Exam.rungStatusText(lv([])) === "Not started",
    "exam level rule: 100% on the first attempt passes");
  const lastTry = [A("B2-R2A", 2, 102), A("B2-R2B", 2, 103), A("B2-R2C", 3, 104)];
  check(lv(lastTry).passed && lv(lastTry).passedAt === Date.parse(lastTry[2].at) && !lv(lastTry).movedOn &&
    !lv(lastTry.slice(0, 2)).passed && !lv(lastTry.slice(0, 2)).finished && lv(lastTry.slice(0, 2)).attemptsLeft === 1 && Exam.rungStatusText(lv(lastTry.slice(0, 2))) === "2 of 3 attempts used",
    "exam level rule: 100% on the third attempt passes; two attempts under 100% leave one attempt (\"2 of 3 attempts used\")");
  const low = [A("B2-R2A", 2, 4), A("B2-R2B", 2, 5), A("B2-R2C", 2, 6)]; // 89%-style scores never pass: 67% each
  check(!lv(low).passed && lv(low).movedOn && lv(low).outcome === "moved-on" && lv(low).finished && lv(low).movedOnAt === Date.parse(low[2].at) && lv(low).attemptsLeft === 0 &&
    Exam.rungStatusText(lv(low)) === "Moved on" && lv(low.slice(0, 2)).attemptsLeft === 1 && lv(low.slice(0, 1)).attemptsLeft === 2 && !lv(low.slice(0, 2)).movedOn,
    "exam level rule: 3 attempts under 100% moves on (not passed); 1 and 2 attempts leave 2 and 1 attempts");
  const almost = [A("B2-R2A", 3, 105, { total: 2, max: 3 }), A("B2-R2B", 29, 106, { total: 99, max: 100 }), A("B2-R2C", 0, 107, { total: 0, max: 3 })];
  check(!lv(almost.slice(0, 2)).passed && lv(almost).movedOn, "exam level rule: 99% is not 100%; 0% still moves on at the third attempt");
  const afterMove = low.concat([A("B2-R2A", 3, 108)]);
  check(lv(afterMove).movedOn && !lv(afterMove).passed && lv(afterMove).outcome === "moved-on",
    "exam level rule: whichever comes first - a 100% after moving on is practice and doesn't change \"Moved on\"");
  const helped = [A("B2-R2A", 2, 7, { help: true }), A("B2-R2B", 2, 8), A("B2-R2C", 2, 9)];
  const helped4 = helped.concat([A("B2-R2A", 2, 10)]);
  check(!lv(helped).movedOn && lv(helped).done === 2.5 && lv(helped).attemptsLeft === 1 && Exam.rungStatusText(lv(helped)) === "2½ of 3 attempts used" && lv(helped4).movedOn,
    "exam level rule: a \"Say it simply\" attempt counts as half (2½ of 3), so it takes a fourth attempt to move on; half an attempt left counts as 1 left");
  check(lv([A("B2-R2A", 3, 109, { help: true })]).passed, "exam level rule: 100% with \"Say it simply\" passes (its marks are counted as before; it only counts half towards the 3 attempts)");
  const pasted = [A("B2-R2A", 2, 11), A("B2-R2B", 3, 12, { pasteFlag: true }), A("B2-R2C", 2, 13)];
  check(!lv(pasted).passed && !lv(pasted).movedOn && lv(pasted).completions === 2, "exam level rule: a paste-flagged attempt counts for nothing (it can't pass and isn't one of the 3, decision 16)");
  const retried = [A("B2-R2A", 0, 14), A("B2-R2A", 3, 14), A("B2-R2B", 2, 15), A("B2-R2C", 2, 16)];
  check(!lv(retried).passed && lv(retried).completions === 3 && lv(retried).movedOn,
    "exam level rule: each attempt's first check counts; a retry in the same visit doesn't (0/3 then 3/3 counts as 0/3)");
  const old = [R("B2-R2A", 2, 3, 3, { first: true }), R("B2-R2A", 2, 1, 3, { first: false }), R("B2-R2B", 2, 2, 3, { first: true }), R("B2-R2C", 2, 2, 3, { first: true })];
  check(lv(old).passed && lv(old).completions === 3 && !lv(old.slice(1)).passed && lv(old.slice(1)).completions === 2,
    "exam level rule: records from before EM5 (no visit): each question's first attempt is its one attempt");
  const r1half = [R("B2-R1A", 1, 3, 3, { visit: v(17), step: 1 })];
  const r1full = r1half.concat([R("B2-R1A", 1, 4, 4, { visit: v(17), step: 2 })]);
  const r1bad = r1half.concat([R("B2-R1A", 1, 3, 4, { visit: v(17), step: 2 })]);
  check(Exam.rungStatus(B2, 1, r1half).completions === 0 && !Exam.rungStatus(B2, 1, r1half).passed, "exam level rule: an exam level 1 attempt needs both its parts");
  check(Exam.rungStatus(B2, 1, r1full).passed && Exam.rungStatus(B2, 1, r1full).completions === 1 && !Exam.rungStatus(B2, 1, r1bad).passed && Exam.rungStatus(B2, 1, r1bad).completions === 1,
    "exam level rule: 100% on exam level 1 means every mark of both parts (6 of 7 isn't enough)");
  const thenBad = three.concat([A("B2-R2A", 0, 19), A("B2-R2B", 0, 20)]);
  check(lv(thenBad).passed && lv(thenBad).outcome === "passed", "exam level rule: once passed, an exam level stays passed");
  const mixedOnly = [1, 2, 3].map((i) => R("B2-Q" + i, 5, 3, 3, { visit: v(30 + i), set: "mixed" }));
  check(!Exam.rungStatus(B2, 5, mixedOnly).passed && Exam.rungStatus(B2, 5, mixedOnly).completions === 0 && !Exam.packProgress(B2, mixedOnly).started,
    "exam level: mixed-set answers aren't exam level progress (decision 11)");
  // ----- 1b. Exam level 5 keeps its own rule: 80% first time across 3 attempts; it can't be moved on from -----
  const F = (i, total, o) => R("B2-Q" + i, 5, total, 3, Object.assign({ visit: v(200 + i) }, o || {}));
  const full5 = [F(1, 3), F(2, 2), F(3, 3)]; // 8/9 = 89%
  const f5 = (x) => Exam.rungStatus(B2, 5, x);
  check(f5(full5).passed && !f5(full5.slice(0, 2)).passed && Exam.rungStatusText(f5(full5.slice(0, 2))) === "2 of 3 attempts done, 83% so far" && Exam.rungStatusText(f5(full5)) === "Passed" &&
    f5(full5).rule === "window" && f5(full5).done === 3,
    "exam level 5 keeps its rule: 3 attempts at 80% or more first time passes (89%); 2 don't (\"2 of 3 attempts done, 83% so far\")");
  const low5 = [F(1, 3), F(2, 2), F(3, 2)]; // 7/9 = 78%
  check(!f5(low5).passed && f5(low5).pct === 78 && !f5(low5).movedOn && !f5(low5).finished && f5(low5).outcome === null,
    "exam level 5 keeps its rule: 78% across 3 attempts doesn't pass, and it can't be \"moved on\" from");
  const many5 = [1, 2, 3].map((i) => F(i, 1, { visit: v(300 + i) })).concat([1, 2, 3].map((i) => F(i, 1, { visit: v(310 + i) })));
  check(!f5(many5).passed && !f5(many5).movedOn && !f5(many5).finished && f5(many5).completions === 6 && !Exam.packStatus(B2, many5, {}).completed && !Exam.packStatus(B2, many5, {}).passed,
    "exam level 5: six attempts at 33% never pass or move on, so the exam set is not completed");
  const helped5 = [F(1, 3, { help: true }), F(2, 3), F(3, 3)], helped54 = helped5.concat([F(1, 3, { visit: v(320) })]);
  check(!f5(helped5).passed && f5(helped5).done === 2.5 && f5(helped54).passed, "exam level 5 keeps its rule: a \"Say it simply\" attempt counts as half, so it takes a fourth to pass");
  const pasted5 = [F(1, 3), F(2, 3, { pasteFlag: true }), F(3, 3)];
  check(!f5(pasted5).passed && f5(pasted5).completions === 2, "exam level 5 keeps its rule: a paste-flagged attempt doesn't count");
  check(f5(full5.concat([F(1, 0, { visit: v(330) }), F(2, 0, { visit: v(331) })])).passed, "exam level 5 keeps its rule: once passed, it stays passed");
  // Exam set status: reached is the highest exam level passed; passed is exam level 5; Continue goes to the first exam level neither passed nor moved on from.
  const full = [1, 2, 3].map((i) => R("B2-Q" + i, 5, 3, 3, { visit: v(40 + i) }));
  const st = Exam.packStatus(B2, three.concat(full), { now: t0 });
  check(st.reached === 5 && st.passed && st.firstUnpassed === 1 && st.firstOpen === 1 && st.next === "#pack/B2/spot" && Exam.packStatusText(st) === "Passed" &&
    Exam.packStatusText(Exam.packStatus(B2, three, { now: t0 })) === "Exam level 2 passed" && Exam.packStatusText(Exam.packStatus(B2, [], {})) === "Not started yet",
    "exam set status: \"Exam level 2 passed\", \"Passed\" when exam level 5 is passed; Continue goes to the first exam level not passed");
  const movedR1 = [1, 2, 3].map((i) => [R("B2-R1A", 1, 2, 3, { visit: v(400 + i), step: 1 }), R("B2-R1A", 1, 3, 4, { visit: v(400 + i), step: 2 })]).flat();
  const sm = Exam.packStatus(B2, movedR1, { now: t0 });
  check(sm.rungs[0].movedOn && !sm.rungs[0].passed && sm.reached === 0 && sm.firstUnpassed === 1 && sm.firstOpen === 2 && sm.next === "#pack/B2/read" && Exam.packStatusText(sm) === "Moved on to exam level 2" &&
    !sm.completed && Exam.startHighNudge(sm, 2) === null && Exam.startHighNudge(sm, 3).rung === 2,
    "exam set status: Continue skips an exam level that was moved on from; it isn't counted as passed (reached stays 0); no start-high nudge for it");
  // ----- 2. Secured: secured.js's rule with Exam Mode top passes (the same cases as secured.js's own tests) -----
  const DAY = 86400000, start = Date.parse("2026-10-01T09:00:00Z");
  const top = (d, o) => Object.assign({ id: "x-s" + d, at: new Date(start + d * DAY).toISOString(), questionId: "B2-Q" + (1 + (d % 3)), rung: 5, total: 3, max: 3, recorded: true, first: false, visit: "v-s" + d }, o || {});
  const unitTop = (d) => ({ kind: "attempt", result: "pass", hints: 0, unit: "u", phase: "endless", at: new Date(start + d * DAY).toISOString() });
  const same = (days, at) => { const a = Exam.packSecured(B2, days.map((d) => top(d)), start + at * DAY), b = Sec.score(days.map(unitTop), "u", start + at * DAY);
    return a.secured === b.secured && a.score === b.score && a.floor === b.floor && a.timesAt100 === b.timesAt100; };
  check([[[0], 3], [[0, 1], 3], [[0, 1], 8], [[0, 1], 15], [[0, 1], 60], [[0, 1, 30], 31], [[0, 1, 30], 45], [[0, 1, 3], 9]].every(([d, at]) => same(d, at)),
    "secured: the same score, floor and returns as secured.js's own rule for the same pass times (two to secure; 10 a week; the floor; a return to 100%)");
  const s1 = Exam.packSecured(B2, [top(0), top(1)], start + 2 * DAY), s2 = Exam.packSecured(B2, [top(0), top(1)], start + 15 * DAY), s3 = Exam.packSecured(B2, [top(0), top(1), top(30)], start + 31 * DAY);
  check(!Exam.packSecured(B2, [top(0)], start + DAY).secured && s1.score === 100 && s1.band === "Secured" && s2.score === 80 && s2.band === "Fading" && s3.score === 100 && s3.floor === 60,
    "secured: two top passes make 100% (Secured); it fades 10 points a week (80% Fading after two weeks); one more top pass brings it back to 100%, floor 60%");
  check(!Exam.packSecured(B2, [top(0), top(1, { total: 2 })], start + 2 * DAY).secured && !Exam.packSecured(B2, [top(0), top(1, { help: true })], start + 2 * DAY).secured &&
    !Exam.packSecured(B2, [top(0), top(1, { pasteFlag: true })], start + 2 * DAY).secured && Exam.packSecured(B2, [top(0), top(1, { set: "mixed" })], start + 2 * DAY).secured &&
    !Exam.packSecured(B2, [top(0), top(0, { id: "x-retry", at: new Date(start + DAY).toISOString() })], start + 2 * DAY).secured,
    "secured: a top pass is 80% or more first time (2/3 isn't), with no \"Say it simply\" and no paste flag; a mixed set's counts; a retry in the same visit doesn't");
  const revisit = Exam.packStatus(B2, three.concat([top(0), top(1)]), { now: start + 15 * DAY });
  check(revisit.revisit && /^#q\/B2-Q/.test(revisit.next) && !Exam.packStatus(B2, [top(0), top(1)], { now: start + 2 * DAY }).revisit,
    "revisit: under 100% the card says Revisit and Continue goes to rung 5 (the question done least)");
  // ----- 3. Nudges and the "not done yet" warning -----
  check(Exam.startHighNudge(Exam.packStatus(B2, three, {}), 3).rung === 1 && /You haven't passed exam level 1 yet/.test(Exam.startHighNudge(Exam.packStatus(B2, three, {}), 3).text) &&
    Exam.startHighNudge(Exam.packStatus(B2, three, {}), 1) === null && Exam.startHighNudge({ firstOpen: null }, 5) === null,
    "nudge, starting high: opening an exam level above the first not finished says so (no block); not on that exam level or below");
  check(Exam.lowNudge(3, 1, 3).rung === 2 && Exam.lowNudge(3, 1, 3).text === "Try exam level 2 first." && Exam.lowNudge(3, 2, 4) === null && Exam.lowNudge(1, 0, 3).rung === null,
    "nudge, doing badly: a first try under 50% suggests exam level N - 1 (none below exam level 1); 50% doesn't");
  const B3p = P("B3");
  const w = (units) => Exam.pnlWarnings(B3p, units, Curr);
  check(w({}).length === 2 && w({}).map((x) => x.text).join(" | ") === "You haven't done Selection (Pythons and Ladders level 8) yet. You can still try this exam set. | You haven't done Range checks (Pythons and Ladders level 7) yet. You can still try this exam set." &&
    w({ selection: { level: 8 }, "validation-range": { level: 7 } }).length === 0 && w({ selection: { level: 7 }, "validation-range": { level: 9 } }).length === 1 &&
    w({ selection: { level: 9, placement: { status: "pending" } }, "validation-range": { level: 9 } }).length === 1,
    "\"not done yet\": a unit not started, below the level, or its placement not done, warns with the unit and level; reaching the level clears it");
  // The map (Theo, after EM5): each pnl entry starts at the first level where students WRITE the construct, so its first
  // level has write tasks in that unit (file handling has none: its whole-lines level 8 stands in), and every level
  // listed is one of them. Blocks (base.json) and packs alike.
  const T = require(path.join(ROOT, "tasks.json"));
  const tasksAll = Array.isArray(T) ? T : T.tasks;
  const writes = (unit, level) => tasksAll.some((x) => x.unit === unit && x.level === level && ["write", "scratch"].includes(x.type));
  const pnlOk = (e) => (e.unit === "file-handling" ? e.levels.join() === "8" : e.levels[0] >= 7 && e.levels.every((l) => writes(e.unit, l)));
  const entries = data.blocks.map((b) => [b.id, b.pnl]).concat(data.packs.map((p) => ["pack " + p.id, p.pnl]));
  const badPnl = entries.filter(([, pnl]) => !(Array.isArray(pnl) && pnl.length && pnl.every((e) => Curr.UNITS.some((u) => u.id === e.unit) && e.levels.length && pnlOk(e)))).map(([id]) => id);
  check(!badPnl.length, "every block's and pack's pnl names a Pythons and Ladders unit, starting at a level where students write the construct (levels 7-10; file handling, with no write tasks, 8)" +
    (badPnl.length ? " — " + badPnl.join(", ") : ""));
  check(data.packs.every((p) => p.kind !== "block" || JSON.stringify(p.pnl) === JSON.stringify(data.blocks.find((b) => b.id === p.blocks[0]).pnl)),
    "a block pack's pnl is its block's");
  // ----- 4. The landing page: Blocks in teaching order, then Putting blocks together; Next up -----
  const live = Exam.livePacks(data.packs);
  const sec = Exam.landingSections(data, live, []);
  const bo = sec.blocks.map((p) => p.blocks[0]);
  check(bo.every((b, i) => i === 0 || data.teachingOrder.indexOf(b) > data.teachingOrder.indexOf(bo[i - 1])) && sec.combinations.every((p) => p.kind === "combination") &&
    sec.nextUp === sec.blocks[0].id && Exam.landingSections(data, live, full.concat([1, 2, 3].map((i) => R("B1-Q" + i, 5, 2, 2, { visit: v(50 + i) })))).nextUp === "B3",
    "landing: building blocks in teaching order, then Combinations; Next up is the first exam set not passed");
  // ----- 4a. Tier names and the order of the exam sets (the main site's unit order) -----
  {
    const Cur = require(path.join(ROOT, "curriculum.js"));
    const seq = Cur.UNIT_GROUPS.filter((g) => ["fundamentals", "advanced", "validation", "searching-sorting"].includes(g.id)).flatMap((g) => g.units);
    const pos = (u) => seq.indexOf(u) + 1;
    const num = (a, b) => a.localeCompare(b, undefined, { numeric: true });
    const bk = Object.fromEntries(data.blocks.map((b) => [b.id, { first: Math.min(...b.pnl.map((e) => pos(e.unit))), last: Math.max(...b.pnl.map((e) => pos(e.unit))), tier: b.tier }]));
    const derived = (t) => Object.keys(bk).filter((b) => bk[b].tier === t).sort((a, b) => bk[a].first - bk[b].first || bk[a].last - bk[b].last || num(a, b));
    const cdesc = (p) => p.blocks.map((b) => bk[b].first).sort((a, b) => b - a);
    const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
    const combosDerived = data.packs.filter((p) => p.kind !== "block").sort((a, b) => cmp(cdesc(a), cdesc(b)) || num(a.id, b.id)).map((p) => p.id);
    const ordered = Exam.landingSections(data, Exam.livePacks(data.packs), []);
    const ids = (g) => g.packs.map((p) => p.id).join();
    check(seq.length === 28 && seq[0] === "output" && seq[7] === "strings" && pos("variables") === 2 && pos("selection") === 5 && pos("lists") === 10,
      "unit order: the main site's menu order (fundamentals, then advanced, then validation, then searching and sorting)");
    check(ids(ordered.groups[0]) === "B1,B2,B3,B6,B4,B5,B7" && ids(ordered.groups[1]) === "B11,B14,B12,B8,B10,B9,B15" && ids(ordered.groups[2]) === "B17,B16,B13" && ids(ordered.groups[3]) === "C1,C5,C3,C2,C6,C7,C4,C8",
      "order: Core B1 B2 B3 B6 B4 B5 B7; Common B11 B14 B12 B8 B10 B9 B15; Curveball B17 B16 B13; Combinations C1 C5 C3 C2 C6 C7 C4 C8");
    check([1, 2, 3].every((t, i) => ids(ordered.groups[i]) === derived(t).join()) && ids(ordered.groups[3]) === combosDerived.join(),
      "order: the data's order is what the main site's unit order gives (first unit that teaches each block; a combination by its latest block)");
    check(["B1:variables", "B2:selection", "B3:selection", "B6:loops-condition", "B4:loops-count", "B5:lists", "B7:functions-basic", "B11:variables", "B12:maths", "B8:loops-condition", "B10:strings", "B9:functions-return",
      // Decision 42: casting (B14) and files (B15) moved from Curveball to Common, because both appeared in the 2026
      // paper (7(b) and 7(d), 7 marks). B13, B16 and B17 stay in Curveball.
      "B14:data-types", "B17:random", "B16:lists", "B15:file-handling", "B13:arrays-2d"].every((s) => { const [b, u] = s.split(":"); return seq[bk[b].first - 1] === u; }) &&
      ordered.groups.slice(0, 3).every((g, i) => g.packs.every((p) => bk[p.blocks[0]].tier === i + 1)) && data.blocks.filter((b) => b.tier === 1).length === 7 && data.blocks.filter((b) => b.tier === 2).length === 7 && data.blocks.filter((b) => b.tier === 3).length === 3 && ["B14", "B15"].every((id) => data.blocks.find((b) => b.id === id).tier === 2),
      "order: each block's matched unit as reported; casting (B14) and files (B15) are Common (7 Core, 7 Common, 3 Curveball)");
    check(ordered.groups.map((g) => g.title).join() === "Core,Common,Curveball,Combinations" && ordered.groups.map((g) => g.id).join() === "tier1,tier2,tier3,together" && Exam.TIER_NAMES[1] === "Core" &&
      data.teachingOrder.join() === ordered.blocks.map((p) => p.blocks[0]).join() && data.packOrder === undefined && data.packs.map((p) => p.id).slice(0, 1).join() === "C1",
      "headings: Core, Common, Curveball and Combinations (the ids stay tier1, tier2, tier3, together); the Blocks page and the landing page share the order");
    const ej2 = fs.readFileSync(path.join(ROOT, "exam.js"), "utf8");
    check(/All Core<\/button>/.test(ej2) && /TIER_NAMES\[b\.tier\]/.test(ej2) && /Core building blocks come up more often/.test(ej2) && /<strong>Curveball<\/strong>/.test(Exam.TUTORIAL.map((t) => t.html).join(" ")),
      "headings: the mixed-set shortcut, block labels and note, and the tutorial use the new names");
    const OLD = /\b(tier [123]|less common|occasional|putting (building )?blocks together)\b/i;
    const visibleTexts = []; // every student-facing string in exam.js, plus the library's text
    for (const p of [[Exam.TIER_NAMES[1], Exam.TIER_NAMES[2], Exam.TIER_NAMES[3]], ordered.groups.map((g) => g.title), Exam.TUTORIAL.map((t) => t.title + " " + t.html)]) visibleTexts.push(...p);
    const oldNames = visibleTexts.concat(Exam.livePacks(data.packs).flatMap((p) => [p.title, (p.display || {}).title || ""])).filter((t) => OLD.test(String(t)));
    check(oldNames.length === 0, "wording: no student-facing text says Tier 1, Tier 2, Tier 3, Less common, Occasional or Putting blocks together" + (oldNames.length ? " — " + oldNames[0] : ""));
  }  // ----- 4b. Student fixes after first use: completed packs, rung picker, sections, finish panel, encoding -----
  const doneRecs = [1, 2, 3].map((i) => R("B1-Q" + i, 5, 2, 2, { visit: v(70 + i) }));
  const B1p = P("B1"), stBefore = Exam.packStatus(B1p, [], {}), stAfter = Exam.packStatus(B1p, doneRecs, {});
  check(!stBefore.completed && stBefore.completedAt === null && stBefore.next === "#pack/B1/" + Exam.rungsOf(B1p)[0].key &&
    stAfter.completed && stAfter.passed && stAfter.completedAt === Date.parse(doneRecs[2].at),
    "completed: a pack is completed when rung 5 is passed (the existing rule), the date is that pass's time; Continue starts at rung 1 before then");
  const secDone = Exam.landingSections(data, live, doneRecs);
  check(secDone.groups.length >= 2 && secDone.groups.reduce((n, g) => n + g.packs.length, 0) === sec.blocks.length + sec.combinations.length &&
    secDone.groups.find((g) => g.packs.some((p) => p.id === "B1")).complete === 1 && secDone.groups[secDone.groups.length - 1].id === "together" &&
    secDone.groups.every((g) => g.id === "together" || g.packs.every((p) => data.blocks.find((b) => b.id === p.blocks[0]).tier === Number(g.id.slice(4)))),
    "sections: block packs grouped by their block's tier, then Putting blocks together; each counts its completed packs");
  const ejs = fs.readFileSync(path.join(ROOT, "exam.js"), "utf8");
  check(/st\.completed \? "#pack\/" \+ p\.id : st\.next/.test(ejs) && /st\.completed \? "Try again"/.test(ejs) && /em-badge-completed">Completed/.test(ejs) && /"Completed " \+ esc\(shortDay\(st\.completedAt\)\)/.test(ejs) &&
    /In progress: /.test(ejs) && /"Not started"/.test(ejs),
    "pages: a completed pack shows a Completed badge and date, its button is Try again and opens the rung picker; the picker shows each rung's status");
  check(/const lead = st\.completed \? "" : X\.packStatusText\(st\)/.test(ejs) && /statusLine\(st, cur, p\) \+/.test(ejs),
    "pages: a completed pack card drops the \"Passed\" status word (the Completed badge says it); other cards keep their status text");
  // The finish panel's four states (X.levelFinish) and where Next exam level shows (never while attempts are left).
  const finishTexts = [];
  {
    const rsx = (xs) => Exam.rungStatus(B2, 2, xs);
    const cx = (xs, i) => Exam.completionsOf([B2.questions.find((q) => q.id === xs[i].questionId)], xs).find((c) => c.visit === xs[i].visit);
    const fl = (xs, i) => Exam.levelFinish(2, rsx(xs.slice(0, i + 1)), cx(xs.slice(0, i + 1), i));
    const tryTwo = [A("B2-R2A", 2, 501), A("B2-R2B", 2, 502), A("B2-R2C", 2, 503)];
    check(fl(tryTwo, 0).state === "open" && fl(tryTwo, 0).text === "Score 2 of 3. You have 2 attempts left. Get 100% to move on now, or you'll move on after your third attempt." &&
      fl(tryTwo, 1).text === "Score 2 of 3. You have 1 attempt left. Get 100% to move on now, or you'll move on after your third attempt.",
      "finish text, attempts left: \"Score X of Y. You have N attempts left. Get 100% to move on now, or you'll move on after your third attempt.\"");
    check(fl(three, 0).state === "passed" && fl(three, 0).text === "Exam level 2 passed: 100% on this attempt." && fl(three, 0).score === "Score 3 of 3." && fl(three, 0).heading === "Exam level 2 passed",
      "finish text, passed: \"Exam level N passed: 100% on this attempt.\"");
    check(fl(tryTwo, 2).state === "moved-on" && fl(tryTwo, 2).text === "You've used your 3 attempts. Moving on to exam level 3." && Exam.levelFinish(4, rsx(tryTwo), cx(tryTwo, 2)).text === "You've used your 3 attempts. Moving on to exam level 5.",
      "finish text, third attempt without 100%: \"You've used your 3 attempts. Moving on to exam level N+1.\"");
    const extra = tryTwo.concat([A("B2-R2A", 3, 504)]), extraPassed = three.concat([A("B2-R2A", 1, 505)]);
    check(fl(extra, 3).state === "already-moved-on" && /You already moved on from exam level 2\./.test(fl(extra, 3).text) && fl(extraPassed, 3).state === "already-passed" && /You already passed exam level 2\./.test(fl(extraPassed, 3).text) &&
      Exam.levelFinish(2, rsx(tryTwo.slice(0, 1)), null).text.startsWith("This attempt wasn't recorded"),
      "finish text: an extra attempt after a pass or moving on says so (practice), and an unrecorded attempt says it wasn't recorded");
    finishTexts.push(...[fl(tryTwo, 0), fl(three, 0), fl(tryTwo, 2), fl(extraPassed, 3), fl(extra, 3)].flatMap((x) => [x.heading, x.text, x.score]));
    const all = ["passed", "moved-on", "open", "already-passed", "already-moved-on"];
    check(all.every((st) => [fl(three, 0), fl(tryTwo, 2), fl(tryTwo, 0), fl(extraPassed, 3), fl(extra, 3)].some((x) => x.state === st)) &&
      [fl(three, 0), fl(tryTwo, 2), fl(tryTwo, 0), fl(extraPassed, 3), fl(extra, 3)].every((x) => !/\b(done|finished)\b/i.test(x.heading + " " + x.text) || x.state !== "open"),
      "finish text: every state is covered, and the attempts-left state never says done or finished");
  }
  const noNext = (ejs.match(/next: asgCtx \? "Back to the assignment" : null, finish: finishPanel\(/g) || []).length;
  check(/opts\.next == null \? ""/.test(ejs) && noNext === 4 && !/"Next: " \+ nextName\(/.test(ejs) &&
    /link\("em-continue", other \? base \+ "\/" \+ other\.variant : base \+ "\/" \+ q\.variant, "Try again"\)/.test(ejs) && /fin\.state === "open" \?/.test(ejs) &&
    (ejs.match(/link\("em-continue em-next-rung", nextAfter\(n\), "Next exam level"\)/g) || []).length === 1 && /"Try another version"/.test(ejs) && /"Back to exam sets"/.test(ejs) &&
    (ejs.match(/finish: finishPanel\(/g) || []).length === 4 && (ejs.match(/finishPanel\(q, true\)/g) || []).length === 2,
    "pages: the early Next is gone on every single-step exam level page (only after a pass or the third attempt, from the finish panel); Try again only while attempts are left");
  check(/summaryHtml\(levelDoneTitle\(q\),/.test(ejs) && (ejs.match(/summaryHtml\(levelDoneTitle/g) || []).length === 2 && !/"Rung \d done"/.test(ejs) &&
    /rs\.finished \? " done" : ": this attempt"/.test(ejs) && /"Next: see your score"/.test(ejs),
    "pages: a summary says \"done\" only once the exam level is passed or moved on from");
  check(/const rungLabel = \(n\) => "Exam level " \+ n \+ " of 5: "/.test(ejs) && /showTutorial|rungLabel\(1\)/.test(ejs), "pages: each exam level page heading reads \"Exam level N of 5: name\"");
  check(/Exam level 5 is passed with 80% or more first time across 3 attempts\./.test(ejs) && /Exam level 5 passed: exam set /.test(ejs) && /X\.rungStatus\(pack, 5, saved\.attempts\)\.passed/.test(ejs),
    "pages: exam level 5's panel keeps its rule and only its words changed");
  // ----- Wording: no student-facing text says pack, rung, block, variant, "go" or mark point (code names are fine) -----
  {
    // The string literals of a JS source, comments and regex literals skipped (a small scanner: enough for this file's style).
    const literals = (src) => {
      const out = []; let i = 0, prev = "";
      const regexOk = () => /[(,=:\[!&|?{};+\-*%<>~^]$/.test(prev) || prev === "" || /\b(return|typeof|case)$/.test(prev);
      while (i < src.length) {
        const c = src[i];
        if (/\s/.test(c)) { i++; continue; }
        if (c === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
        if (c === "/" && src[i + 1] === "*") { i += 2; while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++; i += 2; continue; }
        if (c === "/" && regexOk()) { i++; let cls = false; while (i < src.length && (src[i] !== "/" || cls)) { if (src[i] === "\\") i++; else if (src[i] === "[") cls = true; else if (src[i] === "]") cls = false; i++; } i++; while (/[a-z]/.test(src[i] || "")) i++; prev = "/re/"; continue; }
        if (c === '"' || c === "'" || c === "`") {
          const q = c; i++; let s = "";
          while (i < src.length && src[i] !== q) { if (src[i] === "\\") { s += src[i + 1]; i += 2; continue; } s += src[i]; i++; }
          i++; out.push(s); prev = "str"; continue;
        }
        prev = /[A-Za-z0-9_$]/.test(c) ? (prev.match(/[A-Za-z0-9_$]+$/) || [""])[0] + c : c; i++;
      }
      return out;
    };
    // What a student reads: attributes, tags and #pack/ addresses removed; a lone code word or a list of css classes isn't text.
    const readable = (t) => t.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/\s(?:class|id|href|src|for|name|value|type|aria-[a-z]+|data-[a-z-]+|role|title)=("[^"]*"|'[^']*')/g, " ").replace(/<[^>]+>/g, " ").replace(/#pack\/[\w\/-]*/g, " ").replace(/\s+/g, " ").trim();
    const BAD = /\b(packs?|rungs?|variants?|parsons|ebb|mark points?)\b|(?<!building )\bblocks?\b|\b(?:a|another|this|each|your|first|next|third|last|one|\d+|more|every)\s+goe?s?\b/i;
    const isText = (t) => /\s/.test(t.trim()) && !/(?:class|id|href)="[^"]*$/.test(t) && !t.split(/\s+/).filter(Boolean).every((w) => /^[a-z][a-z0-9-]*$/.test(w) && w.includes("-"));
    const bad = literals(ejs).filter(isText).map(readable).filter((t) => BAD.test(t));
    check(bad.length === 0, "wording: no string in exam.js (the student pages and the library text) says pack, rung, block, variant, go, Parsons or mark point" + (bad.length ? " — " + bad.slice(0, 4).join(" | ") : ""));
    const OLDT = /\b(tier [123]|less common|occasional|putting (building )?blocks)\b/i;
    const oldLit = literals(ejs).filter(isText).map(readable).concat(literals(fs.readFileSync(path.join(ROOT, "teacher.js"), "utf8")).filter(isText).map(readable), literals(fs.readFileSync(path.join(ROOT, "teacher-data.js"), "utf8")).filter(isText).map(readable)).filter((t) => OLDT.test(t));
    check(oldLit.length === 0 && !OLDT.test(readable(fs.readFileSync(path.join(ROOT, "teacher.html"), "utf8").replace(/<!--[\s\S]*?-->/g, " "))), "wording: no string in exam.js, teacher.js, teacher-data.js or teacher.html says Tier 1, Tier 2, Tier 3, Less common, Occasional or Putting blocks together" + (oldLit.length ? " — " + oldLit[0] : ""));
    const htmlText = readable(fs.readFileSync(path.join(ROOT, "exam.html"), "utf8").replace(/<!--[\s\S]*?-->/g, " "));
    check(!BAD.test(htmlText) && />Exam sets<\/a>/.test(fs.readFileSync(path.join(ROOT, "exam.html"), "utf8")) && />Building blocks<\/a>/.test(fs.readFileSync(path.join(ROOT, "exam.html"), "utf8")),
      "wording: exam.html's navigation says Exam sets and Building blocks");
    // Text built by the library, for every status a student can be in.
    const states = [[], three, low, lastTry.slice(0, 2), movedR1, helped, many5, full5, full];
    const texts = [];
    for (const recs of states) {
      const ps = Exam.packStatus(B2, recs, { now: t0 });
      texts.push(Exam.packStatusText(ps), ...ps.rungs.map((r) => Exam.rungStatusText(r)));
      for (let n = 1; n <= 5; n++) { const h = Exam.startHighNudge(ps, n); if (h) texts.push(h.text); }
    }
    texts.push(...[1, 2, 3, 4, 5].map((n) => Exam.lowNudge(n, 0, 3).text), ...Exam.pnlWarnings(P("B3"), {}, Curr).map((x) => x.text), ...Exam.landingSections(data, live, []).groups.map((g) => g.title),
      ...Exam.TUTORIAL.map((t) => t.title + " " + readable(t.html)), ...Exam.assignableQuestions(data.packs).map((x) => x.label));
    texts.push(...finishTexts);
    const badText = texts.filter((t) => BAD.test(String(t)));
    check(texts.length > 60 && badText.length === 0, "wording: the status text, nudges, warnings, section titles, tutorial, assignment labels and finish text never say pack, rung, block, variant, go or mark point" + (badText.length ? " — " + badText.slice(0, 4).join(" | ") : ""));
    const skel = texts.concat(literals(ejs).filter(isText).map(readable), Object.values(Exam.RUNG_NAMES), Exam.RUNG_SETS.combination.concat(Exam.RUNG_SETS.block).map((r) => r.name + " " + r.what)).filter((t) => /\bskeleton\b/i.test(t));
    check(skel.length === 0 && Exam.rungName(P("C1"), 2) === "Put in order" && Exam.RUNG_NAMES[2] === "Put in order" && Exam.rungNameOf(data.packs, "C1", 2) === "Put in order" &&
      Exam.assignableQuestions(data.packs).some((x) => x.label.startsWith("Exam level 2: Put in order")) && !/Skeleton/.test(Exam.TUTORIAL.map((t) => t.html).join(" ")) && /<strong>Put in order<\/strong>/.test(Exam.TUTORIAL.find((t) => t.id === "rungs").html) &&
      Exam.RUNG_SETS.combination[1].key === "skeleton" && Exam.RUNG_SETS.combination[1].ui === "skeleton",
      "wording: level 2 of the main exam sets is \"Put in order\" everywhere a student or teacher sees it (the library names, tutorial, assignment labels and page text); its key and page stay \"skeleton\" internally");
    const practiceBtn = /id="' \+ p \+ 'again">([^<]+)<\/button>/.exec(ejs), finishBtn = /link\("em-continue", other \? base \+ "\/" \+ other\.variant : base \+ "\/" \+ q\.variant, "([^"]+)"\)/.exec(ejs);
    check(practiceBtn && finishBtn && practiceBtn[1] === "Practise this step" && finishBtn[1] === "Try again" && practiceBtn[1] !== finishBtn[1] && !/id="' \+ p \+ 'again">Try again</.test(ejs) &&
      literals(ejs).filter((l) => l === "Try again").length === 2, // the completed card and the finish link
      "single-step pages: the in-step practice button reads \"Practise this step\" and the finish panel's link that starts a new attempt reads \"Try again\", so the two never share a label");    const lonely = texts.concat(literals(ejs).filter(isText).map(readable)).filter((t) => /(^|[^\w-])levels?\b/i.test(t.replace(/\bexam levels?\b/gi, " ").replace(/Pythons and Ladders levels?/g, " ")));
    check(/" \(Pythons and Ladders level " \+ w\.level \+ "\)<\/a>"/.test(ejs), "wording: the exam set page's \"not done yet\" link says \"Pythons and Ladders level N\", not a bare level");
    check(lonely.length === 0, "wording: \"level\" always appears as \"Exam level N\" or \"Pythons and Ladders level\" on the Exam Mode pages" + (lonely.length ? " — " + lonely.slice(0, 4).join(" | ") : ""));
  }
  check(/try \{ const v = JSON\.parse\(localStorage\.getItem\(SECTIONS_KEY/.test(ejs) && /try \{ localStorage\.setItem\(SECTIONS_KEY/.test(ejs) && /<details class="em-section"/.test(ejs),
    "pages: the sections are collapsible, open or closed is remembered per student in localStorage (inside try/catch)");
  const css2 = fs.readFileSync(path.join(ROOT, "styles.css"), "utf8");
  check((css2.match(/--em-done:/g) || []).length === 3 && (css2.match(/--on-em-done:/g) || []).length === 3 && !/--em-done:\s*(#8e24aa|#c62828|#f5a524|#4fcb7d|#a8f0c4|#ffd34d|#a9d6ff|#1f63c6|#3f2f9e)/i.test(css2),
    "styles.css: the completed-pack colour is in all three themes and isn't one of the Level, Freshness or grade tile colours");
  const packText = fs.readdirSync(path.join(ROOT, "exam-packs")).filter((f) => f.endsWith(".json")).map((f) => fs.readFileSync(path.join(ROOT, "exam-packs", f), "utf8")).concat(fs.readFileSync(path.join(ROOT, "exam-mode.json"), "utf8"));
  check(packText.every((s) => !/Â|â€|\\u00c2|\\u00e2\\u20ac/i.test(s)),
    "no pack text contains a mis-encoded character (Â before £, â€¦ for …)");
  // ----- 5. Mixed sets: which questions -----
  const all17 = data.blocks.map((b) => b.id);
  const cand = Exam.mixedCandidates(data, ["B1", "B2"]);
  check(cand.every((c) => ["B1", "B2"].includes(c.pack.id)) && cand.length === 6, "mixed: only the chosen blocks' packs (and combination packs whose blocks are all chosen)");
  const withC1 = Exam.mixedCandidates(data, ["B1", "B8", "B2", "B6", "B11"]);
  check(withC1.some((c) => c.pack.id === "C1"), "mixed: a combination pack counts once every one of its blocks is chosen");
  const noCore = Exam.pickMixed(data, ["B1", "B2"], 5, [], {}, () => 0.1);
  check(noCore.addedCore && noCore.questions.length === 5 && noCore.questions.some((q) => /^C1-/.test(q)), "mixed: chosen blocks that don't cover C1 still get a C1 question, and the set says so");
  let coreEvery = true;
  for (let i = 0; i < 200; i++) { const p = Exam.pickMixed(data, all17, 3, [], {}); if (!p.questions.some((q) => /^C1-/.test(q)) || p.addedCore) coreEvery = false; }
  check(coreEvery, "mixed: at least one core-combination question in every set (200 random sets of 3 from every block)");
  const draftData = Object.assign({}, data, { packs: data.packs.map((p) => (p.id === "B4" ? Object.assign({}, p, { status: "draft" }) : p)) });
  check(!Exam.pickMixed(draftData, all17, 8, [], {}).questions.some((q) => /^B4-/.test(q)) && !Exam.mixedCandidates(draftData, ["B4"]).length, "mixed: draft packs are left out");
  const doneB1 = { "B1-Q1": 1, "B1-Q2": 1, "B2-Q1": 2 };
  // B1, B2 and the added C1: seven questions not done yet, then B1-Q1 and B1-Q2 (done once), then B2-Q1 (twice).
  const least = Exam.pickMixed(data, ["B1", "B2"], 5, [], doneB1, () => 0.5), least8 = Exam.pickMixed(data, ["B1", "B2"], 8, [], doneB1, () => 0.5);
  check(!least.questions.some((q) => doneB1[q]) && least8.questions.slice(0, 7).every((q) => !doneB1[q]) && ["B1-Q1", "B1-Q2"].includes(least8.questions[7]) && !least8.questions.includes("B2-Q1"),
    "mixed: the least-done questions come first (questions done before come only after every one not done yet, the least done of them first)");
  // Tier weighting: three made-up block packs, one of each tier, one question each; the first pick over 3000 sets.
  const mk = (id, tier) => ({ id, kind: "block", status: "live", blocks: [id], questions: [{ id: id + "-Q1", rung: 5 }] });
  const tierData = { blocks: [{ id: "T1", tier: 1 }, { id: "T2", tier: 2 }, { id: "T3", tier: 3 }], packs: [mk("T1", 1), mk("T2", 2), mk("T3", 3)] };
  const firsts = { T1: 0, T2: 0, T3: 0 };
  for (let i = 0; i < 3000; i++) firsts[Exam.pickMixed(tierData, ["T1", "T2", "T3"], 1, [], {}).questions[0].slice(0, 2)]++;
  check(firsts.T1 > firsts.T2 && firsts.T2 > firsts.T3 && firsts.T3 > 0, "mixed: tier 1 comes up more often than tier 2, and tier 2 more than tier 3 (" + JSON.stringify(firsts) + ")");
  // ----- 6. What a mixed set counts towards: leaderboard, homework, secured, not rung progress -----
  const mx = R("B2-Q1", 5, 3, 3, { visit: v(60), set: "mixed", first: true, points: [{ id: "MP1", awarded: 1, how: "auto" }, { id: "MP2", awarded: 1, how: "auto" }, { id: "MP3", awarded: 1, how: "auto" }] });
  const hw = { units: ["exam-mode"], created_at: new Date(t0 - DAY).toISOString(), due_on: "2099-01-01", task_count: 3 };
  check(Exam.countedFirsts([mx]).length === 1 && HW.examTasks(hw, [mx], () => 1).counted.length === 1 && Exam.topPassTimes(B2, [mx]).length === 1 &&
    Exam.rungStatus(B2, 5, [mx]).completions === 0, "a mixed-set answer counts for the leaderboard, homework (a task) and the pack's secured score, not rung progress");
  const ms = Exam.mixedScore([Object.assign({}, mx, { setId: "m-1" }), R("B1-Q1", 5, 1, 2, { set: "mixed", setId: "m-1", visit: v(61) }), R("B1-Q1", 5, 2, 2, { set: "mixed", setId: "m-1", visit: v(61) })], "m-1");
  check(ms.total === 4 && ms.max === 5 && ms.answered === 2, "mixed: the set's score adds each question's first try in it (4/5)");
  const ov = Exam.classOverview([B2], [{ nickname: "A", recs: three.concat(full, [mx]) }, { nickname: "B", recs: [] }], t0);
  check(ov.students[0].packs.B2.passed && ov.students[0].packs.B2.reached === 5 && ov.students[0].packs.B2.secured === 100 && ov.students[0].packs.B2.band === "Secured" &&
    ov.students[0].mixed_pct === 100 && ov.students[0].mixed_count === 1 && ov.students[1].mixed_pct === null && ov.average.B2.passed === 1 && ov.mixed_average === 100,
    "teacher numbers: passed, the highest rung passed, the secured score and band, and each student's mixed-set average (the same rule as the student's card)");
  // ----- 7. Records and the server (migration 0022) -----
  const row = Exam.toServerRow(Object.assign({}, mx, { points: mx.points }), "B2");
  const back = Exam.fromServerRow(Object.assign({}, row, { timestamp: mx.at }));
  check(row.visit_id === v(60) && row.set_kind === "mixed" && back.visit === v(60) && back.set === "mixed" && !("set_kind" in Exam.toServerRow(three[0], "B2")),
    "records: the visit and a mixed set's \"mixed\" go to the server (visit_id, set_kind) and come back");
  const ES = require(path.join(ROOT, "supabase", "functions", "_shared", "exam-server.js"));
  const good = Object.assign({}, row);
  check(ES.rowProblem(good) === null && ES.rowProblem(Object.assign({}, good, { set_kind: "other" })) === "bad set_kind" && ES.rowProblem(Object.assign({}, good, { rung: 3, set_kind: "mixed" })) === "bad set_kind" &&
    ES.rowProblem(Object.assign({}, good, { visit_id: "nope" })) === "bad visit_id" && ES.noEm5({ code: "42703", message: "column exam_attempts.visit_id does not exist" }) && !ES.noEm5({ code: "42P01", message: "x" }),
    "server: visit_id and set_kind are checked (a mixed set's answer is always a full question); a server without 0022 is told apart from one without Exam Mode");
  const mig = fs.readFileSync(path.join(ROOT, "supabase", "migrations", "0022_exam_mixed.sql"), "utf8").replace(/--.*$/gm, "");
  check(/add column visit_id text/.test(mig) && /add column set_kind text check \(set_kind = 'mixed'\)/.test(mig) && /check \(set_kind is null or rung = 5\)/.test(mig) && !/\b(drop|delete|update|rename)\b/i.test(mig),
    "migration 0022 adds only: visit_id, set_kind ('mixed', full questions only)");
  // ----- 8. The pages -----
  const eh = fs.readFileSync(path.join(ROOT, "exam.html"), "utf8"), ej = fs.readFileSync(path.join(ROOT, "exam.js"), "utf8");
  check(/<a href="#mixed" data-section="mixed">Mixed sets<\/a>/.test(eh) && /id="em-nudges"/.test(eh) && eh.indexOf("secured.js") > 0 && eh.indexOf("secured.js") < eh.indexOf('src="exam.js"') &&
    /keepVisit = true; route\(\); \}\); \/\/ EM5: the same time through/.test(ej) && /Building blocks this question used: /.test(ej) && /title: "Combinations"/.test(ej) && /em-next-label">Next up/.test(ej) &&
    /\(st\.completed \? "Try again" : st\.revisit \? "Revisit" : st\.started \? "Continue" : "Start"\)/.test(ej),
    "pages: Mixed sets in the navigation, the nudge area, secured.js before exam.js; Retry keeps the visit; building blocks named after marking; two landing sections, Next up and Revisit");
}

// "Practise my weak spots", paper practice and "Something wrong with this question?".
console.log("Weak spots, paper practice and reported problems");
{
  const HW = require(path.join(ROOT, "homework.js"));
  const ES = require(path.join(ROOT, "supabase", "functions", "_shared", "exam-server.js"));
  const TD = require(path.join(ROOT, "teacher-data.js"));
  const live = Exam.livePacks(data.packs);
  const P = (id) => data.packs.find((p) => p.id === id);
  const t0 = Date.parse("2026-12-01T10:00:00Z");
  let n = 0;
  // A full question's record: `got` of the question's marks, auto-marked, on day `day`.
  const full = (qid, got, day, extra) => {
    const q = Exam.questionOf(data.packs, qid);
    return Object.assign({ id: "x-w" + (++n), at: new Date(t0 + day * 86400000 + n).toISOString(), questionId: qid, rung: 5, total: got, autoTotal: got, max: q.marks, first: true, recorded: true, help: false, pasteFlag: false,
      visit: "v-w" + n, points: q.markPoints.map((m, i) => ({ id: m.id, awarded: i < got ? 1 : 0, how: "auto" })), notes: [] }, extra || {});
  };
  const marks = (qid) => Exam.questionOf(data.packs, qid).marks;
  const two = (block, fraction, day) => [block + "-Q1", block + "-Q2"].map((id) => full(id, Math.round(marks(id) * fraction), day));

  // ----- Weak spots: the ranking -----
  const recs = two("B1", 1, 1).concat(two("B2", 0, 2), two("B3", 0.5, 3), two("B4", 0.75, 4));
  const rank = Exam.weakRanking(data, recs);
  check(rank.map((r) => r.block).join() === "B2,B3,B4,B1" && rank[0].pct === 0 && rank[3].pct === 100 && rank.every((r) => r.questions === 2),
    "weak spots: building blocks are ranked by their first-attempt score on their own full questions, lowest first (" + rank.map((r) => r.block + " " + Math.round(r.pct)).join(", ") + ")");
  const later = recs.concat([full("B2-Q1", marks("B2-Q1"), 9, { first: false })]);
  check(Exam.weakRanking(data, later)[0].pct === 0, "weak spots: only the first attempt at each question counts");
  const pasted = two("B1", 1, 1).concat([full("B1-Q3", 0, 2, { pasteFlag: true })]);
  check(Exam.weakRanking(data, pasted)[0].pct === 100 && Exam.weakRanking(data, pasted)[0].questions === 2, "weak spots: a paste-flagged answer is left out");
  const helped = two("B1", 1, 1).map((r) => Object.assign(r, { help: true }));
  check(Exam.weakRanking(data, helped)[0].pct === 50, "weak spots: a \"Say it simply\" attempt counts at 50%");
  const selfy = two("B1", 1, 1).map((r) => Object.assign(r, { autoTotal: 0, points: r.points.map((p) => Object.assign({}, p, { how: "self" })) }));
  check(Exam.weakRanking(data, selfy).length === 0, "weak spots: only auto-marked marks count");
  // ----- The minimum -----
  check(Exam.weakRanking(data, [full("B1-Q1", 0, 1)]).length === 0, "weak spots: a building block needs 2 full questions answered");
  check(Exam.pickWeak(data, two("B1", 0, 1).concat(two("B2", 0, 1)), {}) === null && Exam.pickWeak(data, recs, {}) !== null && Exam.pickWeak(data, [], {}) === null,
    "weak spots: no set until 3 building blocks qualify");
  // ----- Ties -----
  const tied = two("B1", 0, 8).concat(two("B3", 0, 2), two("B2", 0, 5));
  check(Exam.weakRanking(data, tied).map((r) => r.block).join() === "B3,B2,B1", "weak spots: a tie goes to the building block done least recently");
  // ----- The set -----
  let shape = true;
  for (let i = 0; i < 100; i++) {
    const pk = Exam.pickWeak(data, recs, {});
    const from = pk.questions.map((id) => Exam.packOfQuestion(data.packs, id).id);
    const core = from.filter((p) => p === "C1").length;
    shape = shape && pk.questions.length === 5 && new Set(pk.questions).size === 5 && core === 1 && ["B2", "B3", "B4"].every((b) => from.includes(b)) && from.filter((p) => p === "B2").length === 2 && !from.includes("B1");
  }
  check(shape, "weak spots: 5 different questions: one core combination, two from the weakest building block and one each from the next two (100 sets)");
  const pk = Exam.pickWeak(data, recs, {});
  const doneOf = (id) => recs.some((r) => r.questionId === id);
  check(pk.questions.filter((id) => /^B[34]-/.test(id)).every((id) => !doneOf(id)), "weak spots: the least-done questions come first");

  // ----- Paper practice: recorded as self-marked, and counted nowhere else -----
  const q = Exam.questionOf(data.packs, "B2-Q3");
  const paper = { id: "x-paper1", at: new Date(t0).toISOString(), questionId: q.id, rung: 5, set: Exam.PAPER_SET, total: q.marks, autoTotal: 0, max: q.marks, attempt: 1, first: true, recorded: true,
    help: false, pasteFlag: false, notes: [], points: q.markPoints.map((m) => ({ id: m.id, awarded: 1, how: "self" })) };
  const row = Exam.toServerRow(paper, "B2", "print('never sent')");
  check(row.points.every((p) => p.status === "self" && p.awarded === 1) && row.notes.join() === "paper-practice" && row.auto_total === 0 && row.auto_max === 0 && !("set_kind" in row),
    "paper practice: every mark is sent as self-marked, with the paper-practice note (no new column)");
  check(ES.rowProblem(Object.assign({}, row, { student_code: undefined })) === null || !("student_code" in row), "paper practice: the server takes the row");
  const noCode = Exam.toServerRow(Object.assign({}, paper, { total: 0, points: paper.points.map((p) => Object.assign({}, p, { awarded: 0 })) }), "B2");
  check(ES.rowProblem(noCode) === null && !("student_code" in noCode), "paper practice: no code, even when marks are lost");
  check(ES.rowProblem(Object.assign({}, noCode, { student_code: "x = 1" })) === "bad paper practice" && ES.rowProblem(Object.assign({}, noCode, { rung: 3 })) === "bad paper practice" &&
    ES.rowProblem(Object.assign({}, noCode, { set_kind: "mixed" })) === "bad paper practice" &&
    ES.rowProblem(Object.assign({}, row, { points: row.points.map((p) => Object.assign({}, p, { status: "auto" })), auto_total: q.marks, auto_max: q.marks })) === "bad paper practice",
    "paper practice: the server refuses code, another level, a mixed set or an auto-marked mark on a paper row");
  const back = Exam.fromServerRow(row);
  check(Exam.isPaper(back) && back.set === "paper", "paper practice: another computer gets it back as paper practice");
  const three = [paper, Object.assign({}, paper, { id: "x-paper2", at: new Date(t0 + 86400000).toISOString() }), Object.assign({}, paper, { id: "x-paper3", at: new Date(t0 + 2 * 86400000).toISOString() })];
  const B2 = P("B2");
  check(Exam.countedFirsts(three).length === 0 && Exam.examBoards([{ nickname: "A", recs: three }]).average.length === 0, "paper practice: not on the leaderboard");
  const ps = Exam.packStatus(B2, three, { now: t0 + 3 * 86400000 });
  check(Exam.rungStatus(B2, 5, three).completions === 0 && !ps.passed && !ps.started && ps.reached === 0 && Exam.packProgress(B2, three).first === null && Exam.scoreSummary(three).length === 0,
    "paper practice: not exam level progress or My exam scores");
  check(!Exam.packSecured(B2, three, t0 + 3 * 86400000).secured && Exam.topPassTimes(B2, three).length === 0, "paper practice: not the secured score");
  check(TD.examLatestPct(B2, three, Exam) === null && Object.values(TD.examTileCounts([{ nickname: "A", recs: three }], live, Exam)).every((c) => c === 0), "paper practice: not the grade-band tiles");
  const paperOn = (block) => [block + "-Q1", block + "-Q2"].map((id) => Object.assign({}, paper, { id: "x-p" + id, questionId: id, max: marks(id), total: 0, points: [] }));
  check(Exam.weakRanking(data, paperOn("B1").concat(paperOn("B2"), paperOn("B3"))).length === 0, "paper practice: not the weak-spots ranking");
  const hw = { units: ["exam-mode"], created_at: new Date(t0 - 86400000).toISOString(), due_on: "2099-01-01", task_count: 3 };
  check(HW.examTasks(hw, [paper], () => 1).counted.length === 1, "paper practice: counts as a homework task");
  check(Exam.doneCount(q, [paper], {}) > 0, "paper practice: a question done on paper counts as done, so others come first");
  const ov = Exam.classOverview([B2], [{ nickname: "A", recs: three }, { nickname: "B", recs: [] }], t0);
  check(ov.students[0].paper_count === 3 && ov.students[1].paper_count === 0 && ov.missed.every((m) => m.students === 0) && ov.help.length === 0 && !ov.students[0].packs.B2.started,
    "paper practice: the teacher gets a count per student; the most-missed mark points and help rates leave it out");
  // ----- The picker -----
  const one = [];
  for (let i = 0; i < 100; i++) one.push(Exam.pickMixed(data, ["B1"], 1, [], {}, null, { seen: {}, forceCore: false }).questions[0]);
  check(one.every((id) => /^B1-/.test(id)), "paper practice: a set of 1 comes from the chosen building blocks (no core combination is forced)");
  let core3 = true;
  for (let i = 0; i < 100; i++) core3 = core3 && Exam.pickMixed(data, ["B1"], 3, [], {}, null, { seen: {}, forceCore: true }).questions.some((id) => /^C1-/.test(id));
  check(core3, "paper practice: a set of 3 has a core-combination question, as Mixed sets do");
  const b1 = Exam.fullQuestionsOf(P("B1")).map((x) => x.id);
  const seen = Object.fromEntries(b1.slice(1).map((id) => [id, true]));
  check(Exam.pickMixed(data, ["B1"], 1, [], {}, null, { seen, forceCore: false }).questions[0] === b1[0], "paper practice: a question whose answer hasn't been seen comes first");
  // ----- What the student marks by -----
  const all5 = data.packs.flatMap((p) => p.questions.filter((x) => x.rung === 5));
  const texts = all5.flatMap((x) => Exam.studentGuidance(x).concat(Exam.slipsFor(x).flatMap((s) => [s.what, s.feedback])));
  const jargon = texts.filter((t) => /\b[MB]P\d|\bdecision \d|\brung\b|\bvariant\b|mark point|follow-through|\bthe brief\b/i.test(t));
  check(jargon.length === 0, "paper practice: the guidance and slips shown to students have no internal codes or references" + (jargon.length ? " — " + jargon.slice(0, 3).join(" | ") : ""));
  check(all5.every((x) => Exam.slipsFor(x).every((s) => s.what && s.feedback)) && Exam.slipsFor(Exam.questionOf(data.packs, "B1-Q1")).length > 1, "paper practice: each slip has its short feedback line");
  // ----- The pages and the migration -----
  const ej = fs.readFileSync(path.join(ROOT, "exam.js"), "utf8"), eh = fs.readFileSync(path.join(ROOT, "exam.html"), "utf8");
  check(/<a href="#paper" data-section="paper" id="exam-paper-link">Paper practice<\/a>/.test(eh) && /href="#weak">Practise my weak spots<\/a>/.test(ej) && /Picked from the building blocks you have scored lowest on\./.test(ej) &&
    /Write your answer on paper\. Don\\'t open the answer until you\\'ve finished\./.test(ej) && /Only tick a mark if your answer earned it\. In the exam, an examiner will mark it\./.test(ej) &&
    /Answer a few more questions first, then this will pick your weakest building blocks\./.test(ej) && /This does not change your mark\. Your teacher will read it\./.test(ej),
    "pages: the new links and the agreed lines");
  check(/app\.innerHTML = html \+ \(BE && reportCtx \? reportHtml\(\) : ""\);/.test(ej) && /const BE = !preview && self\.Backend && self\.Backend\.enabled/.test(ej), "pages: the report link is only added in backend mode, never in local mode or a preview");
  check(Exam.REPORT_KINDS.map((k) => k[1]).join("; ") === "Wording or a character looks wrong; The mark or feedback looks wrong; The question doesn't make sense; Something else" && Exam.REPORT_NOTE_MAX === 300,
    "report: the four types and the 300 characters");
  check(!/(?<![\w.])TIER_NAMES\b/.test(ej.slice(ej.indexOf("// ===================== Browser page"))), "pages: the building block picker reads the tier names from the library (X.TIER_NAMES); a bare name stopped Mixed sets opening");
  const mig = fs.readFileSync(path.join(ROOT, "supabase", "migrations", "0023_exam_reports.sql"), "utf8").replace(/--.*$/gm, "");
  check(/create table public\.exam_reports/.test(mig) && /enable row level security/.test(mig) && /private\.my_student_ids\(\)/.test(mig) && /references public\.students \(id\) on delete cascade/.test(mig) &&
    />= 5 then/.test(mig) && !/\b(drop|rename|update)\b|alter table public\.(?!exam_reports)/i.test(mig.replace(/grant [^;]+;/gi, "")), "migration 0023 only adds the reports table, with row-level security, the cascade and the 5-a-day backstop");
}

// The review docs (EM4 section 5) are made from the pack files, so they never drift from the data.
{
  const rv = require(path.join(ROOT, "tools", "exam-review.js"));
  // Every pack has its review doc (C1: C1-variants.md; every block pack: <id>.md).
  for (const pack of data.packs) {
    for (const { file } of rv.docsFor(pack.id)) {
      const p = path.join(ROOT, "docs", "exammode", "review", file);
      check(fs.existsSync(p) && rv.docIsCurrent(fs.readFileSync(p, "utf8"), pack),
        "docs/exammode/review/" + file + " was made from the pack as it is now (its fingerprint matches; else run node tools/exam-review.js " + pack.id + ")");
    }
  }
}

// Some checks above finish later (the server's rules are async): the summary waits for every one (pendingChecks).
function finish() {
  if (--pendingChecks > 0) return;
  console.log("\n" + (checks - failures) + " of " + checks + " Exam Mode checks passed.");
  process.exit(failures ? 1 : 0);
}
finish();
