// Exam Mode review docs (prompt EM4, decision 32): node tools/exam-review.js [pack id ...]
// Writes docs/exammode/review/<id>.md for a pack (B3.md), and C1-variants.md for C1's EM4 additions (its B and C
// variants and Concert tickets), for Theo to read before a pack goes live. Made from exam-mode.json (built from
// exam-packs/), with the marker run on every test answer, so a doc never drifts from the data: each doc carries the
// pack's fingerprint, which tests/exam-mode.js checks against the pack as it is now.
// With no ids: every pack (each block pack's <id>.md, and C1's variants; content batches add their packs).
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const Exam = require(path.join(ROOT, "exam.js"));
const OUT_DIR = path.join(ROOT, "docs", "exammode", "review");
// The review docs a pack has: C1's are its EM4 additions (C1-variants.md); every other pack has <id>.md.
const docsFor = (id) => (id === "C1" ? [{ file: "C1-variants.md", opts: { variants: true } }] : [{ file: id + ".md", opts: {} }]);

const fingerprint = (pack) => crypto.createHash("sha256").update(JSON.stringify(pack)).digest("hex").slice(0, 12);
const FINGERPRINT_LINE = (pack) => "Pack fingerprint: `" + fingerprint(pack) + "`";

function runMarker(jobs) {
  if (!jobs.length) return [];
  const driver = [
    "import sys, json", "sys.path.insert(0, " + JSON.stringify(ROOT) + ")", "import exam_marker",
    "jobs = json.loads(sys.stdin.read())", "out = []",
    "for j in jobs:",
    "    if j.get('runTests'): out.append(exam_marker.run_tests(j['code'], j['question'], j['runTests']))",
    "    else: out.append(exam_marker.mark_answer(j['code'], j['question']))",
    "print(json.dumps(out))",
  ].join("\n");
  const res = spawnSync(process.env.PYTHON || "python", ["-c", driver], { input: JSON.stringify(jobs), encoding: "utf8", maxBuffer: 256 * 1024 * 1024,
    env: Object.assign({}, process.env, { PYTHONIOENCODING: "utf-8", PYTHONDONTWRITEBYTECODE: "1" }) });
  if (res.error || res.status !== 0) throw new Error("Could not run Python: " + (res.error || res.stderr));
  return JSON.parse(res.stdout);
}

// ---------- Markdown pieces ----------
const fence = (code, lang) => "```" + (lang || "") + "\n" + String(code).replace(/\s+$/, "") + "\n```";
const cell = (s) => String(s == null ? "" : s).replace(/\|/g, "\\|").replace(/\n/g, "<br>");
const codeCell = (s) => (String(s).includes("\n") ? "<code>" + cell(String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/ {2}/g, "&nbsp; ")) + "</code>" : "`" + String(s).replace(/\|/g, "\\|") + "`");
const table = (head, rows) => "| " + head.join(" | ") + " |\n|" + head.map(() => " --- ").join("|") + "|\n" + rows.map((r) => "| " + r.join(" | ") + " |").join("\n");
const testLine = (t) => {
  const bits = [];
  if (t.given) bits.push("given `" + t.given.trim().replace(/\n/g, "; ") + "`");
  if (t.call) bits.push("calls `" + t.call.name + "(" + t.call.args.map((a) => JSON.stringify(a)).join(", ") + ")`");
  if (t.files) bits.push("files " + JSON.stringify(t.files));
  if (t.random) bits.push("random " + JSON.stringify(t.random));
  const ins = (t.inputs || []).length ? "types " + t.inputs.map((x) => "`" + x + "`").join(", ") : "no input";
  const want = [];
  if (t.expectText) want.push("shows " + t.expectText.map((x) => "\"" + x + "\"").join(" and "));
  if (t.expectNotText) want.push("doesn't show " + t.expectNotText.map((x) => "\"" + x + "\"").join(" or "));
  if (t.expectOutput) want.push("outputs exactly \"" + t.expectOutput + "\"");
  if (t.expectLine) want.push("shows " + t.expectLine.map((x) => "\"" + x + "\"").join(" and ") + " on one line (case, spaces and colons ignored; a number matched whole)");
  if (t.expectCase) want.push("shows " + t.expectCase.map((x) => "\"" + x + "\"").join(" and ") + " with its case exactly as written");
  if (t.expectNumbers) want.push("prints " + t.expectNumbers.join(", "));
  if ("expectReturn" in t) want.push("returns " + JSON.stringify(t.expectReturn));
  if (t.expectVars) want.push("leaves " + Object.entries(t.expectVars).map(([k, v]) => k + " = " + JSON.stringify(v)).join(", "));
  if (t.expectFiles) want.push("leaves the files " + JSON.stringify(t.expectFiles));
  return "- **" + t.id + "**: " + [ins].concat(bits).join(", ") + (t.spare && t.spare.length ? " (then a spare " + t.spare.map((x) => "`" + x + "`").join(", ") + " that mustn't be used)" : "") +
    (want.length ? " → " + want.join("; ") : "") + (t.note ? ". _" + t.note + "_" : "");
};
const MISTAKE_TEXT = (pack) => Object.fromEntries((pack.mistakes || []).map((m) => [m.id, m.text]));

function paper(q) {
  const out = [];
  out.push("> " + q.stem);
  if (q.showGiven && q.given) out.push(">\n> Already written (shown in ERL):\n>\n" + Exam.toErl(q.given).split("\n").map((l) => ">     " + l).join("\n"));
  if (q.opening) out.push(">\n> " + q.opening);
  if (q.bullets && q.bullets.length) out.push(">\n" + q.bullets.map((b) => "> - " + b).join("\n"));
  if (q.rider) out.push(">\n> _" + q.rider + "_");
  out.push(">\n> [" + q.marks + "]");
  const lines = [out.join("\n")];
  if (q.answerFormat) lines.push("Answer-format line: _" + q.answerFormat + "_");
  if (q.sayItSimply) lines.push("**Say it simply:** " + q.sayItSimply);
  return lines.join("\n\n");
}

function markPointsMd(q) {
  return q.markPoints.map((m) => {
    const extra = [];
    if (m.followThroughOn) extra.push("follows through on " + m.followThroughOn.join(", "));
    if (m.check.failIf) extra.push("lost for the named mistake " + m.check.failIf.join(", "));
    let s = "- **" + m.id + "** (" + m.block + "): " + m.text + (extra.length ? " _(" + extra.join("; ") + ")_" : "") + "\n  - Feedback when missed: \"" + m.feedback + "\"";
    for (const [k, v] of Object.entries(m.misconceptions || {})) s += "\n  - Feedback for the mistake " + k + ": \"" + v + "\"";
    return s;
  }).join("\n") + (q.penaliseOnceOn ? "\n\nA repaired slip (missing quotes, a missing colon, = for ==, => for >=) is penalised once, on " + q.penaliseOnceOn + "." : "") +
    (q.guidance && q.guidance.length ? "\n\n**Marking guidance (shown with the model answer):**\n" + q.guidance.map((g) => "- " + g).join("\n") : "");
}

// Decision 37: code with a for-each loop is shown in Python in the ERL view, with one line saying why.
const erlNote = (code) => (Exam.pythonOnlyNote(code) ? "_" + Exam.pythonOnlyNote(code) + "_\n\n" : "");

function modelMd(q) {
  const erl = q.modelERL || Exam.toErl(q.modelPython, Exam.erlOpts(q));
  return "**Model answer (Python):**\n\n" + fence(q.modelPython, "python") + "\n\n**Model answer (OCR Exam Reference Language):**\n\n" + erlNote(erl) + fence(erl);
}

function answersMd(q, marked) {
  const ids = q.markPoints.map((m) => m.id);
  let agree = 0, n = 0;
  const rows = q.testAnswers.map((a) => {
    const r = marked[q.id + "|" + a.id];
    const got = Object.fromEntries(r.points.map((p) => [p.id, p.awarded]));
    const same = ids.every((id) => got[id] === a.expected[id]);
    ids.forEach((id) => { n++; if (got[id] === a.expected[id]) agree++; });
    return ["**" + a.id + "**", cell(a.what) + (a.mistake ? " _(mistake: " + a.mistake + ")_" : ""), ids.map((id) => a.expected[id]).join(" ") + " = " + a.total,
      ids.map((id) => (got[id] == null ? "?" : got[id])).join(" ") + " = " + r.total + (r.notes.length ? " (" + r.notes.join(", ") + ")" : ""), same ? "✓" : "✗ **differs**"];
  });
  const extras = (q.extraChecks || []).map((x) => { const r = marked[q.id + "|extra|" + x.what]; return "- " + x.what + ": expected " + x.total + "/" + q.marks + ", marked " + r.total + "/" + q.marks + (r.notes.length ? " (" + r.notes.join(", ") + ")" : "") + (r.total === x.total ? " ✓" : " ✗"); });
  return "**Test answers** (marks in the order " + ids.join(", ") + "). Marker agreement: " + agree + "/" + n + " mark points.\n\n" +
    table(["Answer", "What it is", "Examiner's marks", "Marker's marks", "Same?"], rows) + "\n\n" +
    "<details><summary>The test answers' code</summary>\n\n" + q.testAnswers.map((a) => "**" + a.id + "**: " + a.what + "\n\n" + fence(a.code || "(blank)", "python")).join("\n\n") + "\n\n</details>" +
    (extras.length ? "\n\n**Extra checks** (Claude's sanity checks, not the 95% gate):\n" + extras.join("\n") : "");
}

function testsMd(q) {
  return (q.tests || []).length ? "**Tests the marker runs:**\n" + q.tests.map(testLine).join("\n") : "";
}

// ---------- Each rung ----------
function decodeMd(q, pack, marked) {
  const d = q.activity, mt = MISTAKE_TEXT(pack);
  const opts = d.bulletToCode.map((item, i) => "**Bullet " + (i + 1) + ":** " + q.bullets[i] + " (mark point " + item.point + ")\n\n" +
    table(["Option, as shown (ERL)", "Python (Show in Python)", "", "Why it doesn't earn the mark"], Exam.sortedOptions(item).map((o) => [
      codeCell(o.erl || (o.code.includes("\n") ? Exam.toErl(o.code, Exam.erlOpts(q)) : Exam.toErlLine(o.code, Exam.erlOpts(q)))), codeCell(o.code), o.right ? "**right**" : "",
      o.right ? "" : cell(o.why) + (o.mistake ? " _(named mistake: " + o.mistake + ")_" : "")])) +
    [...new Set(item.options.filter((o) => !o.erl).map((o) => Exam.pythonOnlyNote(o.code)).filter(Boolean))].map((note) =>
      "\n\n_" + (note === Exam.FOREACH_NOTE ? "An option with a for-each loop: " : "An option with Python file code: ") + note + "_").join("")).join("\n\n");
  const pairs = d.examiner.map((pair, i) => {
    const A = q.testAnswers.find((a) => a.id === pair.a), B = q.testAnswers.find((a) => a.id === pair.b);
    const mp = q.markPoints.find((m) => m.id === pair.point);
    return "**Pair " + (i + 1) + "** (mark point " + pair.point + ": " + mp.text + ")" + (pair.mistake ? " _(named mistake: " + pair.mistake + ")_" : "") +
      "\n\nAnswer A (test answer " + pair.a + "), as shown in ERL:\n\n" + erlNote(A.code) + fence(Exam.toErl(A.code, Exam.erlOpts(q))) + "\n\nAnswer B (test answer " + pair.b + "):\n\n" + erlNote(B.code) + fence(Exam.toErl(B.code, Exam.erlOpts(q))) +
      "\n\nThe answer that earns it: **" + pair.right.toUpperCase() + "**. Reasons offered:\n" + Exam.sortedReasons(pair).map((r) => "- " + (r.right ? "**(right)** " : "") + r.text).join("\n");
  }).join("\n\n");
  return paper(q) + "\n\n#### Part 1: Bullet to code\n\n" + opts + "\n\n#### Part 2: Mark it like an examiner\n\n" + pairs +
    "\n\n#### The rung question's mark scheme (the examiner pairs are its test answers)\n\n" + markPointsMd(q) + "\n\n" + modelMd(q) + "\n\n" + testsMd(q) + "\n\n" + answersMd(q, marked);
}

function readMd(q, pack, marked) {
  const a = q.activity;
  const prog = (a.erl ? Exam.numberedLines(a.erl, true) : Exam.numberedLines(a.code, false, Exam.erlOpts(q))).map((l) => String(l.n).padStart(2) + "  " + l.text).join("\n");
  const items = a.items.map((it, i) => {
    const head = "**" + (i + 1) + ". " + it.prompt + "**" + (it.inputs && it.inputs.length ? " (the program is run with " + it.inputs.map((x) => "`" + x + "`").join(", ") + ")" : it.inputs ? " (the program needs no input)" : "");
    if (it.type === "typed") {
      const r = marked[q.id + "|read|" + i];
      return head + " _(typed)_\n\n- Accepted: " + it.accept.map((x) => "\"" + x + "\"").join(", ") + " (spaces at the ends, case and runs of spaces ignored)\n- Feedback when wrong: \"" + it.why + "\"" +
        (r ? "\n- The program really outputs: \"" + r.trim().replace(/\n/g, " / ") + "\"" + (it.lastLine ? " (the answer is its last line: \"" + Exam.readShown(it, r).trim() + "\")" : it.countOf ? " (the answer is how many lines show \"" + it.countOf + "\": " + Exam.readShown(it, r) + ")" : "") : "");
    }
    return head + " _(multiple choice)_\n\n" + table(["Option", "", "Reason shown when picked"], Exam.readOptions(it).map((o) => [cell(o.text), o.right ? "**right**" : "", o.right ? "" : cell(o.why) + (o.mistake ? " _(named mistake: " + o.mistake + ")_" : "")])) +
      (it.verify ? "\n\n_Checked by running the program: " + (it.verify.optionsAreInputs ? "only the right option, typed in, outputs \"" + it.verify.output + "\"."
        : it.countOf ? "the right option is how many lines show \"" + it.countOf + "\"." : it.lastLine ? "the right option is the last line it outputs." : "the right option is what it outputs.") + "_" : "");
  }).join("\n\n");
  return "> " + q.stem + "\n\nThe program, as shown (ERL only: this rung has no \"Show in Python\" or \"Say it simply\"):\n\n" + (a.erl ? "_Written in ERL by hand (the gate runs the Python behind it)._\n\n" : erlNote(a.code)) + fence(prog) + "\n\nPython behind it:\n\n" + fence(a.code, "python") + "\n\n" + items;
}

function completeMd(q, pack) {
  const f = q.activity;
  const shown = Exam.fillErl(f, Exam.erlOpts(q));
  const gaps = f.gaps.map((g, i) => ["Gap " + (i + 1), (g.accept || []).map((x) => "`" + x + "`").join(", "), (g.acceptErl || []).map((x) => "`" + x + "`").join(", ") || "(the same)",
    cell(g.why) + (g.mistake ? " _(named mistake: " + g.mistake + ")_" : ""), (g.wrong || []).map((w) => "`" + w.answer + "`: " + cell(w.why) + (w.mistake ? " _(" + w.mistake + ")_" : "")).join("<br>")]);
  return paper(q) + "\n\nThe algorithm, as shown (ERL; \"Show in Python\" switches):\n\n" + erlNote(f.code) + fence(shown) + "\n\n" +
    table(["Gap", "Accepted (Python)", "Accepted (ERL)", "Feedback when wrong", "Named wrong answers and their feedback"], gaps) +
    "\n\nA mark per gap (" + f.gaps.length + "). Spaces and the case of keywords are ignored; text in quotes must match exactly.\n\n" + modelMd(q) + "\n\n" + testsMd(q) +
    "\n\n_The gate runs the algorithm with every accepted Python answer in turn and checks it passes every test._";
}

function fixMd(q, pack, marked) {
  const a = q.activity;
  const erlLines = Exam.numberedLines(a.code, false, Exam.erlOpts(q));
  const prog = erlLines.map((l) => String(l.n).padStart(2) + "  " + l.text).join("\n");
  const py = Exam.numberedLines(a.code, true).map((l) => String(l.n).padStart(2) + "  " + l.text).join("\n");
  const shownN = (pyLine) => (erlLines.find((l) => l.py === pyLine) || {}).n;
  const errs = a.errors.map((e, i) => "- **Error " + (i + 1) + "**: line " + shownN(e.line) + " in ERL (line " + e.line + " in Python)" + (e.mistake ? " _(named mistake: " + e.mistake + ")_" : "") + "\n" +
    "  - Corrected line accepted if it makes the tests pass, for example: " + e.fix.map((x) => "`" + x + "`").join(", ") + "\n  - Feedback: \"" + e.why + "\"").join("\n");
  const wrong = (a.wrongFixes || []).map((w) => "- `" + w.code + "` (line " + w.line + "): " + w.why + " Marker: " + (marked[q.id + "|wrong|" + w.code] ? "fails the tests ✓" : "**passes the tests ✗**")).join("\n");
  return "> " + q.stem + "\n>\n> [" + q.marks + "]\n\nThe code, as shown (ERL, numbered; \"Show in Python\" switches):\n\n" + erlNote(a.code) + fence(prog) + "\n\nIn Python:\n\n" + fence(py, "python") +
    "\n\nFor each error the student picks a line number and types the corrected line in Python: a mark for the line, a mark for a correction that works (put in at the line's indent, every other error put right, the tests run).\n\n" +
    errs + "\n\n**With every correction (the model program):**\n\n" + fence(q.modelPython, "python") + "\n\n" + testsMd(q) +
    "\n\n**Checked by the marker:** with every correction the tests pass: " + (marked[q.id + "|fixed"] ? "✓" : "✗") + "; as given they fail: " + (marked[q.id + "|given"] ? "✓" : "✗") +
    (wrong ? "\n\n**Wrong corrections (each must fail):**\n" + wrong : "");
}

function skeletonMd(q, pack, marked) {
  const sk = q.activity;
  return paper(q) + "\n\n**Lines to put in order** (shown in ERL, one line at a time):\n\n" + fence(sk.lines.map((l) => (l.match(/^\s*/)[0]) + Exam.toErlLine(l)).join("\n")) +
    "\n\nIn Python:\n\n" + fence(sk.lines.join("\n"), "python") + "\n\n**Lines that aren't needed:**\n" + sk.distractors.map((d) => "- `" + d.line + "`: " + d.why).join("\n") +
    "\n\n" + modelMd(q) + "\n\n" + testsMd(q) + "\n\n" + answersMd(q, marked);
}

function fillMd(q, pack, marked) {
  const f = q.activity;
  const ans = Exam.gapAnswers(f, q.modelPython) || [];
  return paper(q) + "\n\nThe program with its gaps, as shown (ERL; \"Show in Python\" switches):\n\n" + erlNote(f.code) + fence(Exam.fillErl(f, Exam.erlOpts(q))) + "\n\nIn Python:\n\n" + fence(f.code, "python") +
    "\n\n" + table(["Gap", "Accepted", "Show answer puts in"], f.gaps.map((g, i) => ["Gap " + (i + 1), g.accept ? g.accept.map((x) => "`" + x + "`").join(", ") : "pattern `" + g.acceptPattern + "`", "`" + (ans[i] || "") + "`"])) +
    "\n\nA mark per gap, and one for the completed program working on " + f.tests.join(" and ") + ".\n\n" + modelMd(q) + "\n\n" + testsMd(q) + "\n\n" + answersMd(q, marked);
}

function stepsMd(q, pack, marked) {
  const st = q.activity.steps;
  return paper(q) + "\n\n**Steps** (one editor, Run allowed; Next or Show answer puts each step's code in):\n\n" +
    st.map((s) => "**Step " + s.n + ": " + s.task + "** (checked by `" + s.check.rule + "`" + (s.check.tests ? " on " + s.check.tests.join(", ") : "") + ")\n\n" + fence(s.code, "python")).join("\n\n") +
    "\n\n#### The question's mark scheme\n\n" + markPointsMd(q) + "\n\n" + modelMd(q) + "\n\n" + testsMd(q) + "\n\n" + answersMd(q, marked);
}

function fullMd(q, pack, marked) {
  return paper(q) + "\n\n#### Mark scheme\n\n" + markPointsMd(q) + "\n\n" + modelMd(q) + "\n\n" + testsMd(q) + "\n\n" + answersMd(q, marked);
}

const DRAW = { decode: decodeMd, skeleton: skeletonMd, fill: (q, p, m) => (q.activity.type === "complete" ? completeMd(q, p) : fillMd(q, p, m)), steps: stepsMd, read: readMd, fix: fixMd };

// ---------- What the marker says (one Python run for the whole doc) ----------
function markAll(pack, qs) {
  const jobs = [], keys = [];
  for (const q of qs) {
    for (const a of q.testAnswers || []) { jobs.push({ code: a.code, question: q }); keys.push(q.id + "|" + a.id); }
    for (const x of q.extraChecks || []) { jobs.push({ code: x.code, question: q }); keys.push(q.id + "|extra|" + x.what); }
    const a = q.activity || {};
    if (a.errors) {
      jobs.push({ code: Exam.fixedCode(a), question: q, runTests: a.tests }); keys.push(q.id + "|fixed");
      jobs.push({ code: a.code, question: q, runTests: a.tests }); keys.push(q.id + "|given");
      for (const w of a.wrongFixes || []) {
        jobs.push({ code: a.errors.reduce((c, e) => (e.line === w.line ? c : Exam.withLine(c, e.line, e.fix[0])), Exam.withLine(a.code, w.line, w.code)), question: q, runTests: a.tests });
        keys.push(q.id + "|wrong|" + w.code);
      }
    }
    (a.items || []).forEach((it, i) => { if (it.type === "typed") { jobs.push({ code: a.code, question: Object.assign({}, q, { tests: [{ id: "r", inputs: it.inputs }] }), runTests: ["r"] }); keys.push(q.id + "|read|" + i); } });
  }
  const res = runMarker(jobs);
  const out = {};
  keys.forEach((k, i) => {
    const r = res[i];
    if (/\|(fixed)$/.test(k)) out[k] = Object.values(r).every((x) => x.ok);
    else if (/\|given$/.test(k) || /\|wrong\|/.test(k)) out[k] = !Object.values(r).every((x) => x.ok);
    else if (/\|read\|/.test(k)) out[k] = r.r.output;
    else out[k] = r;
  });
  return out;
}

// The doc for a pack. opts.variants: C1's EM4 additions only (variants B and C, and the rung 5 questions added in EM4).
// marked: the marker's results (markAll), or null to make them here.
function reviewDoc(data, packId, opts, marked) {
  opts = opts || {};
  const pack = data.packs.find((p) => p.id === packId);
  const R = Exam.rungsOf(pack);
  const keep = (q) => !opts.variants || (q.rung <= 4 ? q.variant !== "A" : (opts.newQuestions || ["C1-Q3", "C1-Q4"]).includes(q.id));
  const qs = pack.questions.filter(keep);
  marked = marked || markAll(pack, qs);
  const title = (pack.display && pack.display.title) || pack.title;
  const lines = [];
  lines.push("# Review: pack " + pack.id + (opts.variants ? " variants and Concert tickets" : "") + " (" + title + ")");
  lines.push("_Made by `node tools/exam-review.js` from `exam-packs/" + pack.id + ".json`, with the marker run on every test answer. Don't edit by hand: change the pack file, rebuild, and run the script again._\n\n" + FINGERPRINT_LINE(pack));
  const counts = R.slice(0, 4).map((r) => r.name + ": " + Exam.questionsAt(pack, r.n).filter(keep).map((q) => q.variant).join(", ")).join(" · ");
  lines.push("**Status:** " + pack.status + (pack.status === "draft" ? " (students can't see it; teachers can try it in the Exam Mode page's Preview)" : " (students see it)") +
    ". **Kind:** " + pack.kind + " pack, rungs " + R.map((r) => r.n + " " + r.name).join(", ") + ".\n\n**In this doc:** " + counts + " · " + R[4].name + ": " + qs.filter((q) => q.rung === 5).map((q) => q.title).join(", ") + ".");
  // What to check, and the judgement calls.
  const calls = (pack.judgementCalls || []).filter((j) => (opts.variants ? j.scope === "variants" : j.scope !== "variants"));
  lines.push("## Judgement calls for you to check\n\n" + (calls.length ? calls.map((j, i) => (i + 1) + ". " + j.text).join("\n") : "None."));
  if (pack.mistakes && pack.mistakes.length) {
    const where = (id) => {
      const out = [];
      for (const q of qs) {
        const a = q.activity || {};
        const hit = (a.bulletToCode || []).some((it) => it.options.some((o) => o.mistake === id)) || (a.examiner || []).some((p) => p.mistake === id) ||
          (a.items || []).some((it) => (it.options || []).some((o) => o.mistake === id)) || (a.gaps || []).some((g) => g.mistake === id || (g.wrong || []).some((w) => w.mistake === id)) ||
          (a.errors || []).some((e) => e.mistake === id) || (q.testAnswers || []).some((t) => t.mistake === id);
        if (hit) out.push(q.id);
      }
      return out.join(", ");
    };
    lines.push("## The block's named mistakes (from the brief) and where each is used\n\n" + table(["Mistake", "What it is", "Used in"], pack.mistakes.map((m) => ["`" + m.id + "`", cell(m.text), where(m.id)])));
  }
  for (const r of R) {
    const list = r.n === 5 ? qs.filter((q) => q.rung === 5) : Exam.questionsAt(pack, r.n).filter(keep);
    if (!list.length) continue;
    lines.push("## Rung " + r.n + ": " + r.name + "\n\n_" + r.what + "_");
    for (const q of list) {
      lines.push("### " + (r.n <= 4 ? "Variant " + q.variant + ": " : "") + q.title + " (`" + q.id + "`)");
      lines.push(r.n === 5 ? fullMd(q, pack, marked) : DRAW[r.ui](q, pack, marked));
    }
  }
  return lines.join("\n\n") + "\n";
}

// The fingerprint line, for the gate: the doc is current when its fingerprint is the pack's.
const docIsCurrent = (text, pack) => text.includes(FINGERPRINT_LINE(pack));

if (require.main === module) {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, "exam-mode.json"), "utf8"));
  const ids = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const id of ids.length ? ids : data.packs.map((p) => p.id)) {
    for (const d of docsFor(id)) {
      fs.writeFileSync(path.join(OUT_DIR, d.file), reviewDoc(data, id, d.opts, null));
      console.log("Wrote docs/exammode/review/" + d.file);
    }
  }
}
module.exports = { reviewDoc, fingerprint, docIsCurrent, docsFor };
