// Exam Mode (prompts EM1, EM1b): the student page exam.html. The pure parts (marking the Decode rung, checking gaps, the
// ERL view of Python code, the scores summary, the landing page's pack progress, the tutorial's text) are a UMD module,
// ExamMode, tested by tests/exam-mode.js. EM1b (decision 21): a landing page with a card per pack, a tutorial on the
// first visit, rung 1 rebuilt (bullet to code, mark it like an examiner), and each rung set in its own context. The browser part
// below draws the page. Marking of code (rungs 4 and 5) happens in the Python worker (worker.js loads exam_marker.py
// after harness.py), never here. Records are kept in this browser (localStorage); in backend mode (EM2) they also go to
// the class's server through backend.js's outbox, and the page only opens when the class has Exam Mode switched on.
// student-api and teacher-api load this file too, for the switch rule, packProgress and the row conversions (the page
// part below only runs on exam.html).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ExamMode = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Which build of exam-mode.json this file goes with: a short hash of it, written here by tools/build-exam-mode.js (don't
  // edit it by hand). Every page fetches DATA_URL (exam.html, the assignment and home pages, the teacher view), so a push
  // that changes the packs is a new address and no browser keeps serving the old pack list from its cache. They fetch it
  // with cache: "no-cache" as well: GitHub Pages lets browsers keep this file (with its version) for 10 minutes, so the
  // browser checks with the server each time (a small "not changed" reply when it hasn't).
  const DATA_VERSION = "61dd5363aa";
  const DATA_URL = "exam-mode.json?v=" + DATA_VERSION;

  // The mark-point rules exam_marker.py knows (its _rule). A rule not in this list is an error in exam-mode.json.
  // EM4 added the block packs' general rules (exam_marker.py's header says what each does).
  const RULES = ["input_stored", "accumulates", "accumulates_in_loop", "if_tests_input_var", "loop_contains_input_and_work",
    "finishes_on_stop", "spare_unused", "prints_number", "prints_expected_once_after_loop",
    "all", "passes_tests", "prints_text", "prints_expected", "groups", "prints_value", "var_holds", "uses_name", "compares", "defines_function",
    "param_not_input", "returns", "calls_given", "file_contains", "call_in_loop", "randint_range", "repeat_count", "loop_test_compares", "update_in_if",
    // Content batch 1 (B1, B2, B4, B6, B8).
    "shows_text", "prints_nothing", "has_loop", "any", "prints_in_loop", "indexes_with_counter",
    // Content batch 2 (B5, B10, B11, B12).
    "compares_bound", "input_not_cast", "adds_terms", "assigns_op", "prints_variable", "stores_in_array", "prints_after_loop", "assigns_call", "computes_with_params", "prints_param", "no_input_in_function", "not", "returns_or_prints",
      // Content batch 4 (B13–B17).
      "indexes_2d", "loops_over_row", "uses_row", "casts", "adds_names", "opens_file", "closes_file", "writes_value", "reads_file_loop", "running_extreme", "stores_random", "random_index", "shows_random", "compares_product",
      // Content batch 5 (C2–C4).
      "loops_input_times", "average_after_loop", "prints_message", "sets_constant", "range_count", "counter_used_in_loop", "init_before_loop", "loops_over",
      "compares_len", "compares_all", "compares_expr", "compares_cell", "compares_after_loop",
      // 2026 paper (decision 42).
      "prints_result", "shows_totals", "counts_filled", "prints_counts", "compares_counts", "outcomes_follow", "adds_only_valid", "multiplies_inputs", "compares_input_with_picked", "opens_before_write", "writes_result"];
  // The mistakes the marker can name (exam_marker.py _MISCONCEPTIONS), for a mark point's misconceptions and a check's failIf.
  const MARKER_MISTAKES = ["always-true-or", "or-constant", "missing-variable", "wrong-way-round", "stop-zero-gt", "and-or-swapped", "count-reset"];

  // What each of the marker's notes tells the student (the int() note is decision 3's wording).
  const NOTE_TEXT = {
    int: "Your answer would get the marks in the exam. In real Python, add int() around input().",
    "quotes-fixed": "Text such as \"yes\" or \"stop\" needs quote marks round it. One mark was taken off for this, and the rest was marked as if the quotes were there.",
    "syntax-fixed": "Python couldn't read one line (for example a missing colon, or = where == was needed). One mark was taken off for this, and the rest was marked as if it were fixed.",
    "does-not-parse": "Python couldn't read your answer, so it couldn't be marked. Check each point yourself, then fix the line Python can't read.",
    timeout: "Your answer took too long to mark, so it couldn't be marked. Check each point yourself.",
    // Decision 34: int()/float() round input() with a text stop value (books = int(input()) ... while books != "done").
    "cast-text": "Your answer would get the marks in the exam, which ignores int() and float(). In real Python, int() can't turn a word such as \"done\" into a number: check for the stop word first, then convert.",
    "cast-unsure": "Python stopped when int() or float() was given a word such as \"done\", so some points couldn't be marked. Check them yourself.",
    // Content batch 2 (B11): text joined to a number with + and no str(). The exam ignores casting.
    "str-added": "Your answer would get the marks in the exam, which ignores casting. In real Python, put str() round a number before joining it to text with +, or use a comma: print(\"Score:\", score).",
    // Content batch 4: forms the exam accepts, which Python can't run.
    "erl-index": "marks[i, 2] is how ERL writes a table index, so it gets the marks. In Python, write marks[i][2].",
    "erl-random": "random(1, 6) is ERL, so it gets the marks. In Python, write random.randint(1, 6).",
    "import-added": "Your answer would get the marks in the exam. In real Python, put import random at the top of the program.",
    // Decision 39 (B15): ERL's writeLine adds the new line; Python's write() doesn't.
    "write-newline": "In Python, write(name + \"\\n\") so each name goes on its own line.",
    // Decision 42 (2026 paper).
    "no-close": "You don't need to close the file to get the marks in the exam, but it is good practice.",
    "off-end": "In real Python this would crash with an index error. In the exam this still earns the mark.",
    "one-short": "Your loop misses one item of the array. In the exam this still earns the mark, but check your range.",
    "filename-quotes": "The file name needs a quote mark at both ends: open(\"data.txt\", \"r\").",
  };

  // Numbers in a program's output, as the marker matches them: 7, 7.0, 7.00 and £7 are all 7.
  function numbersIn(text) {
    return (String(text || "").match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  }

  // ---------- Rung 1: Decode (rebuilt in EM1b, decision 21) ----------
  // Part 1, bullet to code: for each bullet, the line that earns its mark. choices[i] = the code of the option picked.
  // One point per bullet; each keeps the right line and, for a wrong pick, why it doesn't earn the mark.
  const sortedOptions = (item) => item.options.slice().sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
  function markBullets(decode, choices) {
    const points = decode.bulletToCode.map((item, i) => {
      const given = item.options.find((o) => o.code === (choices || [])[i]) || null;
      return { id: "bullet" + (i + 1), point: item.point, correct: !!(given && given.right), given: given ? given.code : null,
        why: given && !given.right ? given.why : null, answer: item.options.find((o) => o.right).code };
    });
    return { points, total: points.filter((p) => p.correct).length, max: points.length };
  }
  // Part 2, mark it like an examiner: for each pair of answers, which one earns the mark point (one point) and why (one
  // point). picks[i] = { which: "a" | "b", reason: the reason's text }.
  const sortedReasons = (pair) => pair.reasons.slice().sort((a, b) => (a.text < b.text ? -1 : a.text > b.text ? 1 : 0));
  function markExaminer(decode, picks) {
    const points = [];
    decode.examiner.forEach((pair, i) => {
      const pick = (picks || [])[i] || {};
      const why = pair.reasons.find((r) => r.right).text;
      points.push({ id: "pair" + (i + 1) + "-which", point: pair.point, correct: pick.which === pair.right, given: pick.which || null, answer: pair.right });
      points.push({ id: "pair" + (i + 1) + "-why", point: pair.point, correct: pick.reason === why, given: pick.reason || null, answer: why });
    });
    return { points, total: points.filter((p) => p.correct).length, max: points.length };
  }

  // ---------- Rung 3: Fill the gaps (and a block pack's Complete, EM4) ----------
  // A gap is right if it is one of its accept answers (in Python, or acceptErl's ERL forms), or matches acceptPattern.
  // The comparison ignores spaces and the case of keywords (AND, and, And), but not text in quotes. A gap inside print(…)
  // may also be a message and the answer ("Total:", total): every other part must then be text in quotes.
  const KEYWORDS = new Set(["and", "or", "not", "true", "false", "none", "if", "then", "elif", "elseif", "else", "endif", "while", "endwhile", "for", "to", "next",
    "do", "until", "in", "print", "input", "int", "float", "str", "len", "range", "def", "function", "endfunction", "procedure", "endprocedure", "return", "mod", "div"]);
  const squash = (s) => String(s || "").split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/).map((part, i) => (i % 2 ? part
    : part.replace(/[A-Za-z_]\w*/g, (w) => (KEYWORDS.has(w.toLowerCase()) ? w.toLowerCase() : w)).replace(/\s+/g, ""))).join("");
  const isText = (s) => /^(['"]).*\1$/.test(s.trim());
  function splitArgs(s) {
    const out = [];
    let cur = "", q = null, depth = 0;
    for (const ch of String(s)) {
      if (q) { cur += ch; if (ch === q) q = null; continue; }
      if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
      if (ch === "(" || ch === "[") depth++;
      if (ch === ")" || ch === "]") depth--;
      if (ch === "," && depth === 0) { out.push(cur); cur = ""; continue; }
      cur += ch;
    }
    out.push(cur);
    return out;
  }
  function gapRight(gap, given) {
    const g = String(given || "").trim();
    if (!g) return false;
    if (gap.acceptPattern && new RegExp(gap.acceptPattern).test(g)) return true;
    const accept = (gap.accept || []).concat(gap.acceptErl || []).map(squash);
    if (accept.includes(squash(g))) return true;
    const parts = splitArgs(g);
    return parts.length > 1 && parts.some((p) => accept.includes(squash(p))) && parts.every((p) => accept.includes(squash(p)) || isText(p));
  }
  const checkGaps = (fill, answers) => fill.gaps.map((gap, i) => gapRight(gap, (answers || [])[i]));
  // Why a wrong gap is wrong (a block pack's Complete): the named mistake's own line when the answer is one, else the gap's.
  function gapWhy(gap, given) {
    const w = (gap.wrong || []).find((x) => squash(x.answer) === squash(given));
    return w ? w.why : gap.why || "";
  }
  // What Show answer (and Next on a wrong try) puts in each gap of a Complete rung: the ERL form when the code is shown in
  // ERL, else the Python one.
  const completeAnswers = (fill, python) => fill.gaps.map((g) => (!python && g.acceptErl && g.acceptErl.length ? g.acceptErl[0] : (g.accept || [""])[0]));
  function fillCode(fill, answers) {
    const parts = fill.code.split("____");
    return parts.reduce((acc, part, i) => acc + String((answers || [])[i - 1] || "").trim() + part);
  }

  // A test of the completed program passes when it ran with no error, stopped on the stop value (none of the spare
  // inputs used: the spare inputs come after the stop value) and printed each expected number.
  function runPasses(test, r) {
    if (!r || r.error || r.notRun) return false;
    if (r.inputsLeft !== (test.spare || []).length) return false;
    const nums = numbersIn(r.output);
    return (test.expectNumbers || []).every((e) => nums.includes(e));
  }

  // Batch 6: the program a browser run uses for one test, built as the marker builds it (exam_marker.py _program): the
  // test's fixed random numbers (each random function named in test.random returns its list in order), then its given
  // code (or the question's), then the code. offset is the number of lines put before the code, so an error's line can
  // be counted from the student's code.
  function testProgram(q, t, code) {
    let pre = "";
    if (t && t.random) {
      pre += "import random as __exam_random\n__exam_seq = " + JSON.stringify(t.random) + "\n" +
        "def __exam_take(name):\n    if not __exam_seq[name]:\n        raise RuntimeError('the test ran out of random numbers')\n    return __exam_seq[name].pop(0)\n";
      for (const name of Object.keys(t.random)) pre += "__exam_random." + name + " = lambda *a, **k: __exam_take(" + JSON.stringify(name) + ")\n";
    }
    const g = t && t.given != null ? t.given : q && q.given;
    if (g) pre += String(g).replace(/\s+$/, "") + "\n";
    return { code: pre + code, offset: (pre.match(/\n/g) || []).length };
  }

  // ---------- The ERL view (rungs 1-3, decision 3: questions are shown in ERL, "Show in Python" switches) ----------
  // A display of Python code in OCR Exam Reference Language. Only for reading: answers are always Python. Covers the
  // constructs the packs use: while/endwhile, if/elseif/else/endif, for … to … next, functions, input() without int(),
  // print with + and str(), AND/OR/NOT, true/false, // comments.
  function outsideStrings(s, fn) {
    return s.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/).map((part, i) => (i % 2 ? part : fn(part))).join("");
  }
  // ERL has no f-strings (decision 37): f"Due in {m} minutes" is shown as "Due in " + str(m) + " minutes".
  function fstrings(s) {
    const parts = String(s).split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/);
    for (let i = 1; i < parts.length; i += 2) {
      if (!/(^|[^\w])[fF]$/.test(parts[i - 1])) continue;
      parts[i - 1] = parts[i - 1].slice(0, -1);
      const q = parts[i][0], out = [];
      parts[i].slice(1, -1).split(/(\{[^{}]*\})/).forEach((b) => { if (b) out.push(/^\{.*\}$/.test(b) ? "str(" + b.slice(1, -1).trim() + ")" : q + b + q); });
      parts[i] = out.length ? out.join(" + ") : q + q;
    }
    return parts.join("");
  }
  // ERL has no for-each loop (decision 37): code with one (for t in temps:) is shown in Python, with this note.
  const FOREACH_NOTE = "ERL has no for-each loop, so this is shown in Python.";
  const FOREACH = /^\s*for\s+\w+(?:\s*,\s*\w+)*\s+in\s+(?!range\s*\()/m;
  const hasForEach = (code) => FOREACH.test(String(code == null ? "" : code));
  // Batch 4 (B15): Python's file code (a mode, readline, write, with open) looks different in ERL (open, readLine,
  // writeLine, endOfFile, close), so it is shown in Python too, with its own note.
  const FILE_NOTE = "ERL's file commands look different (open, readLine, writeLine, endOfFile, close), so this is shown in Python.";
  const PY_FILE = /\bopen\s*\([^)]*,\s*["'][rwa]|\.readlines?\(|\.write\(|\bwith\s+open\b/;
  const pythonOnlyNote = (code) => (hasForEach(code) ? FOREACH_NOTE : PY_FILE.test(String(code == null ? "" : code)) ? FILE_NOTE : "");
  // keepCasts (batch 4, B14): int() and float() round input() are kept; elsewhere the view leaves them out (decision 3).
  function erlExprBase(s, keepCasts) {
    s = fstrings(s);
    if (!keepCasts) s = s.replace(/\b(?:int|float)\(\s*(input\((?:[^()]|\([^()]*\))*\))\s*\)/g, "$1");
    const pr = /^print\((.*)\)$/.exec(s.trim());
    if (pr) {
      const args = splitArgs(pr[1]).map((a) => a.trim()).filter(Boolean);
      if (args.length > 1) {
        // print(a, b) puts a space between its values, so the ERL join keeps one between every pair: at the end of a
        // text, else at the start of the next text, else as " " between two values (batch 1: print(n, "x", i)).
        const out = [];
        args.forEach((a, i) => {
          let p = isText(a) ? a : "str(" + a + ")";
          if (i > 0 && !isText(args[i - 1])) {
            if (!isText(a)) out.push('" "');
            else if (!/^(['"])\s/.test(a)) p = p[0] + " " + p.slice(1);
          }
          if (isText(a) && i < args.length - 1 && !/\s(['"])$/.test(p)) p = p.slice(0, -1) + " " + p.slice(-1);
          out.push(p);
        });
        s = "print(" + out.join(" + ") + ")";
      }
    }
    return outsideStrings(s, (p) => erlOps(p).replace(/\band\b/g, "AND").replace(/\bor\b/g, "OR").replace(/\bnot\b/g, "NOT")
      .replace(/\bTrue\b/g, "true").replace(/\bFalse\b/g, "false"));
  }
  // Content batch 2 (B10, B12): ERL's own maths and string forms, outside quoted text. // is DIV, % is MOD, ** is ^;
  // len(x) is x.length; x.upper() and x.lower() are x.upper and x.lower; a slice from the start is x.left(n), to the end
  // x.right(n), and any other x.substring(start, length).
  const SLICE = /([A-Za-z_]\w*)\[\s*(-?\w*)\s*:\s*(-?\w*)\s*\]/g;
  function erlOps(p) {
    return p
      // Batch 4: a 2D index is marks[i, 2] in ERL; random.randint(1, 6) is random(1, 6).
      .replace(/([A-Za-z_]\w*)\[([^\[\]:]+)\]\[([^\[\]:]+)\]/g, "$1[$2, $3]")
      .replace(/\brandom\.randint\(/g, "random(")
      .replace(/\blen\(\s*([A-Za-z_][\w.]*(?:\[[^\]]*\])*)\s*\)/g, "$1.length")
      .replace(/\.(upper|lower)\(\)/g, ".$1")
      .replace(SLICE, (m, x, a, b) => {
        if ((a === "" || a === "0") && b && !b.startsWith("-")) return x + ".left(" + b + ")";
        if (a.startsWith("-") && b === "") return x + ".right(" + a.slice(1) + ")";
        if (a !== "" && b === "") return x + ".substring(" + a + ", " + x + ".length - " + a + ")";
        const len = /^\d+$/.test(a) && /^\d+$/.test(b) ? String(Number(b) - Number(a)) : b + " - " + a;
        return x + ".substring(" + (a || "0") + ", " + len + ")";
      })
      .replace(/\s*\/\/\s*/g, " DIV ").replace(/\s*%\s*/g, " MOD ").replace(/\s*\*\*\s*/g, " ^ ");
  }
  // kind (decision 38): "function" or "procedure", what the question asks for; every def is shown as that. Left out,
  // a def is a function when its body returns a value.
  function toErlLine(text, opts) {
    // opts: what the question asks for ("function" or "procedure"), or { kind, keepCasts } (erlOpts).
    const o = opts && typeof opts === "object" ? opts : { kind: opts };
    const kind = o.kind;
    const erlExpr = (s) => erlExprBase(s, o.keepCasts);
    const t = String(text).trim();
    let m;
    if (hasForEach(t) || PY_FILE.test(t)) return t;
    if (/^import\s+random$/.test(t)) return "// import random: Python only (ERL has random() built in)";
    if (t.startsWith("#")) return "//" + t.slice(1);
    if ((m = /^while\s+(.*):$/.exec(t))) return "while " + erlExpr(m[1]);
    if ((m = /^if\s+(.*):$/.exec(t))) return "if " + erlExpr(m[1]) + " then";
    if ((m = /^elif\s+(.*):$/.exec(t))) return "elseif " + erlExpr(m[1]) + " then";
    if (/^else\s*:$/.test(t)) return "else";
    if ((m = /^for\s+(\w+)\s+in\s+range\((.*)\):$/.exec(t))) {
      const a = splitArgs(m[2]).map((x) => outsideStrings(x.trim(), erlOps)); // range(len(temps)) ends at temps.length - 1
      // ERL's for is inclusive: range(3) is 0 to 2, range(1, 11) is 1 to 10 (decision 24); a variable end stays "n - 1".
      // An end of "x + 1" (batch 2, B5: range(len(a) + 1), one past the end) is shown as x, not "x + 1 - 1".
      const last = (end) => (/^-?\d+$/.test(end) ? String(Number(end) - 1) : /\s*\+\s*1$/.test(end) ? end.replace(/\s*\+\s*1$/, "") : end + " - 1");
      return a.length === 1 ? "for " + m[1] + " = 0 to " + last(a[0]) : "for " + m[1] + " = " + a[0] + " to " + last(a[1]);
    }
    if ((m = /^def\s+(.*):$/.exec(t))) return (kind === "procedure" ? "procedure " : "function ") + m[1];
    // ERL has no += (batch 1): total += x shows as total = total + x.
    if ((m = /^([A-Za-z_]\w*(?:\[[^\]]*\])?)\s*([+\-*/])=\s*(.+)$/.exec(t))) return erlExpr(m[1] + " = " + m[1] + " " + m[2] + " " + (/^[\w.]+$|^\(.*\)$/.test(m[3].trim()) ? m[3].trim() : "(" + m[3].trim() + ")"));
    return erlExpr(t);
  }
  // EM4: each ERL line with the Python line it shows (py, 1-based), or null for the end lines ERL adds (endif, endwhile,
  // next, endfunction), so a rung that numbers its lines (Fix, Read the ERL) can number the view the student sees.
  function toErlMapped(code, opts) {
    const kind = opts && typeof opts === "object" ? opts.kind : opts;
    // Code with a for-each loop stays in Python, line for line (decision 37: ERL has no for-each).
    if (pythonOnlyNote(code)) return String(code).replace(/\s+$/, "").split("\n").map((text, i) => ({ text, py: i + 1 }));
    const out = [];
    const open = []; // { indent, kind, end }
    const close = (upTo, keepIf) => {
      while (open.length && open[open.length - 1].indent >= upTo) {
        const top = open[open.length - 1];
        if (keepIf && top.indent === upTo && top.kind === "if") break;
        open.pop();
        // Batch 3: the end line goes before any blank lines (endfunction straight after the body, not after the gap).
        let k = out.length;
        while (k > 0 && out[k - 1].text === "" && out[k - 1].py != null) k--;
        out.splice(k, 0, { text: " ".repeat(top.indent) + top.end, py: null });
      }
    };
    const lines = String(code).replace(/\s+$/, "").split("\n");
    lines.forEach((line, i) => {
      if (!line.trim()) { out.push({ text: "", py: i + 1 }); return; }
      const indent = line.length - line.trimStart().length;
      const t = line.trim();
      close(indent, /^(elif\b|else\s*:)/.test(t));
      // Batch 3 (B7): a def whose body never returns a value is a procedure in ERL (procedure … endprocedure).
      // Decision 38: where the question says which it asks for (kind), every def is shown as that.
      const proc = /^def\b.*:$/.test(t) && (kind ? kind === "procedure" : !isFunctionBody(lines, i, indent));
      out.push({ text: " ".repeat(indent) + (proc ? toErlLine(t, opts).replace(/^function\b/, "procedure") : toErlLine(t, opts)), py: i + 1 });
      let m;
      if (/^while\b.*:$/.test(t)) open.push({ indent, kind: "while", end: "endwhile" });
      else if (/^if\b.*:$/.test(t)) open.push({ indent, kind: "if", end: "endif" });
      else if ((m = /^for\s+(\w+)\b.*:$/.exec(t))) open.push({ indent, kind: "for", end: "next " + m[1] });
      else if (/^def\b.*:$/.test(t)) open.push({ indent, kind: "def", end: proc ? "endprocedure" : "endfunction" });
    });
    close(0, false);
    return out;
  }
  // The def at line i (indent d): does its body return a value (return x), so it is a function rather than a procedure?
  function isFunctionBody(lines, i, d) {
    for (let j = i + 1; j < lines.length; j++) {
      const l = lines[j];
      if (!l.trim()) continue;
      if (l.length - l.trimStart().length <= d) break;
      if (/^\s*(return|____)\s+\S/.test(l)) return true; // a Complete gap where the return goes counts too
    }
    return false;
  }
  const toErl = (code, opts) => toErlMapped(code, opts).map((l) => l.text).join("\n");
  // The ERL view's options for a question (decision 38 and batch 4): what it asks for, and whether casts are kept.
  const erlOpts = (q) => ({ kind: (q && q.subprogram) || undefined, keepCasts: !!(q && q.keepCasts) });
  // A Complete rung's code in ERL (decision 37): a gap whose answer is text in quote marks is converted as text, so
  // print("Delayed by", minutes, ____) doesn't show str() round the gap that takes the word "minutes".
  function fillErl(fill, kind) {
    const parts = String(fill.code).split("____");
    const src = parts.reduce((acc, part, i) => {
      const g = (fill.gaps || [])[i - 1];
      return acc + (g && isText(String((g.accept || [""])[0])) ? '"GAP' + i + '"' : "____") + part;
    });
    return toErl(src, kind).replace(/"(\s*)GAP\d+(\s*)"/g, (m, a, b) => (a ? '" " + ' : "") + "____" + (b ? ' + " "' : ""));
  }
  // The lines a student sees, numbered from 1: [{ n, text, py }] (py: the Python line, null for an ERL end line).
  function numberedLines(code, python, kind) {
    const lines = python ? String(code).replace(/\s+$/, "").split("\n").map((text, i) => ({ text, py: i + 1 })) : toErlMapped(code, kind);
    return lines.map((l, i) => ({ n: i + 1, text: l.text, py: l.py }));
  }

  // ---------- My exam scores ----------
  // Recorded attempts (the model answer not yet opened) → one row per question and rung: the first attempt's score and
  // the best. Rung 4 is one record per step check; its score is the steps passed (first: on their first check). Rung 1
  // is one record per part (step 1 bullet to code, step 2 examiner); its score adds the parts up.
  // Paste-flagged attempts (decisions 16 and 26, EM3) count towards no score: a flagged first attempt gives no first
  // score (null; for rungs 1 and 4, that part or step adds nothing), and the best is the best unflagged one (null if
  // every one was flagged). pasteFlagged: how many were flagged, so the page can say "Paste flagged".
  function scoreSummary(attempts) {
    const groups = new Map();
    for (const a of attempts || []) {
      if (a.recorded === false || isPaper(a)) continue;
      const key = a.questionId + "|" + a.rung;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(a);
    }
    const rows = [];
    for (const list of groups.values()) {
      const { questionId, rung } = list[0];
      const pasteFlagged = list.filter((a) => a.pasteFlag).length;
      if (list.some((a) => a.step != null)) {
        const steps = new Map();
        for (const a of list) {
          if (!steps.has(a.step)) steps.set(a.step, { first: a.pasteFlag ? 0 : a.total, best: a.pasteFlag ? 0 : a.total, max: a.max, counted: !a.pasteFlag });
          else if (!a.pasteFlag) { const s = steps.get(a.step); s.best = Math.max(s.best, a.total); s.counted = true; }
        }
        const max = list[0].stepsTotal || [...steps.values()].reduce((s, x) => s + (x.max || 1), 0);
        const sum = (k) => [...steps.values()].reduce((s, x) => s + x[k], 0);
        const anyCounted = [...steps.values()].some((x) => x.counted);
        rows.push({ questionId, rung, attempts: list.length, pasteFlagged, first: { total: sum("first"), max }, best: anyCounted ? { total: sum("best"), max } : null });
        continue;
      }
      const first = list.find((a) => a.first) || list[0];
      const counted = list.filter((a) => !a.pasteFlag);
      const best = counted.length ? counted.reduce((b, a) => (a.total > b.total ? a : b), counted[0]) : null;
      rows.push({ questionId, rung, attempts: list.length, pasteFlagged, first: first.pasteFlag ? null : { total: first.total, max: first.max },
        best: best ? { total: best.total, max: best.max } : null });
    }
    return rows.sort((a, b) => (a.questionId < b.questionId ? -1 : a.questionId > b.questionId ? 1 : a.rung - b.rung));
  }

  const STORAGE_PREFIX = "pyPractice.exam.v1."; // + student id → { attempts, help, pasteFlags, modelSeen, tutorialSeen, visits }
  // A combination pack's rungs (C1's: decode, skeleton, fill, steps, full). RUNG_KEYS and RUNG_NAMES are those; a block
  // pack has its own (RUNG_SETS.block, decision 32). Always go through rungsOf(pack) / rungName(pack, n).
  const RUNG_NAMES = { 1: "Decode", 2: "Put in order", 3: "Fill the gaps", 4: "One bullet at a time", 5: "Full question" };
  const RUNG_KEYS = ["decode", "skeleton", "fill", "steps"];

  // ---------- Packs, rungs and variants (EM4, decision 32) ----------
  // A pack's kind says which five rungs it has. key: its address (#pack/<id>/<key>); ui: the page that draws it (a block
  // pack's Spot it is a combination's Decode, and its Complete the Fill the gaps page).
  const RUNG_SETS = {
    combination: [
      { n: 1, key: "decode", ui: "decode", name: "Decode", what: "Pick the line of code each bullet needs, then mark two answers like an examiner." },
      { n: 2, key: "skeleton", ui: "skeleton", name: "Put in order", what: "Put the lines of the answer in order." },
      { n: 3, key: "fill", ui: "fill", name: "Fill the gaps", what: "Complete the program." },
      { n: 4, key: "steps", ui: "steps", name: "One bullet at a time", what: "Build the answer one step at a time. You can run your code." },
      { n: 5, key: "full", ui: "full", name: "Full question", what: "Exam-style, marked point by point. No Run button." },
    ],
    block: [
      { n: 1, key: "spot", ui: "decode", name: "Spot it", what: "Pick the line of code each bullet needs, then mark two answers like an examiner." },
      { n: 2, key: "read", ui: "read", name: "Read the ERL", what: "Read code in OCR Exam Reference Language and say what it does." },
      { n: 3, key: "complete", ui: "fill", name: "Complete", what: "Fill the gaps in an algorithm." },
      { n: 4, key: "fix", ui: "fix", name: "Fix", what: "Find the line with the error and write it correctly." },
      { n: 5, key: "write", ui: "full", name: "Write", what: "Exam-style questions, marked point by point. No Run button." },
    ],
  };
  const kindOf = (pack) => (pack && pack.kind === "block" ? "block" : "combination");
  const rungsOf = (pack) => RUNG_SETS[kindOf(pack)];
  const rungName = (pack, n) => ((rungsOf(pack)[n - 1] || {}).name || "");
  // A pack's status (decision 32): "draft" packs are for the teacher's Preview only; students see "live" ones.
  const isLive = (pack) => !!pack && pack.status !== "draft";
  const livePacks = (packs) => (packs || []).filter(isLive);
  const packOfQuestion = (packs, qid) => (packs || []).find((p) => p.questions.some((q) => q.id === qid)) || null;
  const questionOf = (packs, qid) => { const p = packOfQuestion(packs, qid); return p ? p.questions.find((q) => q.id === qid) : null; };
  // The rung name for a pack id, as the teacher's pages and the export show it (a combination's if the pack is gone).
  const rungNameOf = (packs, packId, n) => { const p = (packs || []).find((x) => x.id === packId); return p ? rungName(p, n) : RUNG_NAMES[n] || ""; };
  // A rung's questions: rungs 1-4, its variants in A, B, C order; rung 5, the pool in the pack's order.
  const questionsAt = (pack, n) => pack.questions.filter((q) => q.rung === n).sort((a, b) => (n === 5 ? 0 : String(a.variant).localeCompare(String(b.variant))));
  const fullQuestionsOf = (pack) => questionsAt(pack, 5);
  // How many times the student has done a question: this browser's count of times through it (visits: one per time the
  // rung or question is opened and checked), and at least 1 when there's a recorded try (from another computer, or from
  // before EM4).
  function doneCount(q, recs, visits) {
    const tried = (recs || []).some((r) => r.recorded !== false && r.questionId === q.id && r.rung === q.rung);
    return Math.max((visits && visits[q.id]) || 0, tried ? 1 : 0);
  }
  // Rungs 1-4: the variant done least, the first of A, B, C on a tie (A first, then B, then C, then A again).
  function pickVariant(pack, n, recs, visits) {
    let best = null, least = Infinity;
    for (const q of questionsAt(pack, n)) { const c = doneCount(q, recs, visits); if (c < least) { best = q; least = c; } }
    return best;
  }
  // Rung 5: the pool's questions done least (all of them on a tie), in the pack's order.
  function poolShown(pack, recs, visits) {
    const list = fullQuestionsOf(pack);
    const counts = list.map((q) => doneCount(q, recs, visits));
    const least = Math.min(...counts);
    return list.filter((q, i) => counts[i] === least);
  }
  // Rung 4 of a combination pack: how many steps its question has (null for any other question), as scores count them.
  const stepsTotalOf = (packs, qid) => { const q = questionOf(packs, qid); return q && q.rung === 4 && q.activity && q.activity.steps ? q.activity.steps.length : null; };

  // ---------- Rung 2 of a block pack: Read the ERL (EM4) ----------
  // Two multiple-choice items and a typed "predict the output". A typed answer is right when it is one of the accepted
  // answers after trimming the spaces at its ends, ignoring case and treating a run of spaces as one.
  const normTyped = (s) => String(s == null ? "" : s).trim().replace(/\s+/g, " ").toLowerCase();
  const typedRight = (item, given) => !!normTyped(given) && (item.accept || []).some((a) => normTyped(a) === normTyped(given));
  // What a Read the ERL item's answer is, from the program's output (checked by tests/exam-mode.js against a real run):
  // the whole output; its last line (lastLine, batch 1: a loop prints several lines); or how many lines contain a text
  // (countOf: "How many times is … shown?").
  function readShown(item, output) {
    const lines = String(output == null ? "" : output).split("\n").filter((l) => l.trim());
    if (item.lastLine) return lines.length ? lines[lines.length - 1] : "";
    if (item.countOf) return String(lines.filter((l) => normTyped(l).includes(normTyped(item.countOf))).length);
    return String(output == null ? "" : output);
  }
  const readOptions = (item) => item.options.slice().sort((a, b) => a.text.localeCompare(b.text, "en", { numeric: true }));
  function markRead(act, answers) {
    const points = act.items.map((item, i) => {
      const given = (answers || [])[i];
      if (item.type === "typed") {
        const ok = typedRight(item, given);
        return { id: "item" + (i + 1), correct: ok, given: given == null ? "" : String(given), answer: item.accept[0], why: ok ? null : item.why || null };
      }
      const opt = item.options.find((o) => o.text === given) || null;
      return { id: "item" + (i + 1), correct: !!(opt && opt.right), given: opt ? opt.text : null, why: opt && !opt.right ? opt.why : null, answer: item.options.find((o) => o.right).text };
    });
    return { points, total: points.filter((p) => p.correct).length, max: points.length };
  }

  // ---------- Rung 4 of a block pack: Fix (EM4) ----------
  // The code with one error (variant C: two). For each error the student picks a line and types the corrected line in
  // Python: a mark for the right line, and a mark for a correction that works (put into the code, every other error put
  // right, the tests pass). The correction goes in at the original line's indent.
  function withLine(code, line, text) {
    const lines = String(code).split("\n");
    const indent = ((lines[line - 1] || "").match(/^\s*/) || [""])[0];
    lines[line - 1] = indent + String(text).trim();
    return lines.join("\n");
  }
  // picks: [{ line: the Python line picked (null for an ERL end line or none), text: the corrected line }], one per
  // error. -> one entry per pick: { line: the error's line if the pick is an error's line not already claimed, else
  // null; programs: [{ target, code }], the programs to run for its correction mark (the claimed line; for a wrong line,
  // each error line no pick claims, so a right correction against the wrong number still gets its mark) }.
  function fixPlan(act, picks) {
    const claimed = new Set();
    const lines = (picks || []).map((p) => { const e = act.errors.find((x) => x.line === p.line && !claimed.has(x.line)); if (!e) return null; claimed.add(e.line); return e.line; });
    return (picks || []).map((p, i) => {
      const targets = lines[i] != null ? [lines[i]] : act.errors.map((e) => e.line).filter((l) => !claimed.has(l));
      const typed = p && typeof p.text === "string" && p.text.trim();
      return { line: lines[i], programs: !typed ? [] : targets.map((t) => ({ target: t,
        code: act.errors.reduce((c, e) => (e.line === t ? c : withLine(c, e.line, e.fix[0])), withLine(act.code, t, p.text)) })) };
    });
  }
  // passed[i]: whether any of pick i's programs passed. -> { points: [{ id, correct, ... }], total, max }
  function markFix(act, picks, passed) {
    const plan = fixPlan(act, picks);
    const points = [];
    plan.forEach((pl, i) => {
      points.push({ id: "line" + (i + 1), correct: pl.line != null });
      points.push({ id: "fix" + (i + 1), correct: !!(passed || [])[i] });
    });
    return { points, total: points.filter((p) => p.correct).length, max: points.length, plan };
  }
  // The code with every error put right (the gate checks it is the question's model program).
  const fixedCode = (act) => act.errors.reduce((c, e) => withLine(c, e.line, e.fix[0]), act.code);

  // ---------- The landing page: one card per pack (EM1b, decision 21) ----------
  // EM5 (decisions 10 and 14): rung reached = the highest rung PASSED (rungStatus below); tried = the highest rung tried
  // (EM1b's rule, kept for the teacher's detail). First attempt and best = the full questions tried, added up, as before.
  // next = EM1b's Continue (the first rung not tried yet, then the first full question not tried yet, then the pack
  // page); packStatus has EM5's Continue (the first rung not passed, or Revisit). Mixed sets (EM5) aren't a rung, so
  // they never count here.
  function packProgress(pack, attempts) {
    const rec = (attempts || []).filter((a) => a.recorded !== false && !isMixed(a) && !isPaper(a));
    const full = fullQuestionsOf(pack);
    const tried = (rung) => rec.some((a) => a.rung === rung && questionsAt(pack, rung).some((q) => q.id === a.questionId));
    let triedTo = 0;
    for (let r = 1; r <= 5; r++) if (tried(r)) triedTo = r;
    let reached = 0;
    for (let r = 1; r <= 5; r++) if (rungStatus(pack, r, rec).passed) reached = r;
    const rows = scoreSummary(rec).filter((r) => r.rung === 5 && full.some((q) => q.id === r.questionId));
    // A paste-flagged score (null) adds nothing (EM3).
    const add = (k) => rows.filter((r) => r[k]).reduce((s, r) => ({ total: s.total + r[k].total, max: s.max + r[k].max }), { total: 0, max: 0 });
    const scored = (k) => rows.some((r) => r[k]);
    let next = "#pack/" + pack.id;
    const firstRung = [1, 2, 3, 4].find((r) => !tried(r));
    const firstQ = full.find((q) => !rec.some((a) => a.rung === 5 && a.questionId === q.id));
    if (firstRung) next = "#pack/" + pack.id + "/" + rungsOf(pack)[firstRung - 1].key;
    else if (firstQ) next = "#q/" + firstQ.id;
    return { reached, tried: triedTo, passed: reached === 5, started: rec.some((a) => pack.questions.some((q) => q.id === a.questionId)), fullTried: rows.length, fullCount: full.length,
      first: scored("first") ? add("first") : null, best: scored("best") ? add("best") : null, next,
      pasteFlagged: rec.filter((a) => a.pasteFlag && pack.questions.some((q) => q.id === a.questionId)).length };
  }

  // ---------- Passing a rung (EM5; decisions 10, 14 and 16) ----------
  // A rung is passed when the first-attempt marks of its last 3 completions reach 80%. A completion is one time through
  // a rung 1-4 variant (every part of it: rung 1's two parts, a combination pack's rung 4 steps) or one full question:
  // the records of one visit (rec.visit, EM5), each part's first check counting. A record from before EM5 has no visit:
  // its first attempt (rec.first) is that question's one completion. A completion with "Say it simply" used counts as
  // half (so more are needed to make 3); a paste-flagged one doesn't count at all; a mixed-set answer isn't a rung.
  // Once passed, a rung stays passed (a later window under 80% doesn't take it away).
  const PASS_PCT = 80;
  const PASS_COMPLETIONS = 3;
  const HELP_WEIGHT = 0.5;
  const LOW_PCT = 50;                 // a first attempt under this suggests the rung below (decision 10)
  const MIXED_SET = "mixed";          // rec.set for a mixed-set answer (EM5, decision 11)
  const CORE_PACK = "C1";             // the core combination: at least one in every mixed set (decision 19)
  const isMixed = (r) => !!r && r.set === MIXED_SET;
  // Paper practice (self-marked on paper): rec.set "paper" here, and the note PAPER_NOTE on the server's row (the
  // existing notes column, so no new one). It counts as "done" (least-done picking) and towards homework, and nothing
  // else: not exam levels, scores, the leaderboard, secured scores, grade bands or the weak-spots ranking.
  const PAPER_SET = "paper";
  const PAPER_NOTE = "paper-practice";
  const isPaper = (r) => !!r && r.set === PAPER_SET;
  const byTime = (a, b) => Date.parse(a.at) - Date.parse(b.at) || (a.attempt || 0) - (b.attempt || 0);
  // The parts one time through a question needs: rung 1 its two parts, a combination pack's rung 4 its steps, else one.
  const partsOfQuestion = (q) => (q.rung === 1 ? [1, 2] : q.rung === 4 && q.activity && q.activity.steps ? q.activity.steps.map((s) => s.n) : [null]);
  // Completions of questions qs, oldest first: [{ questionId, visit, t, total, max, help, mixed }]. opts.mixed: count
  // mixed-set answers too (a pack's secured score); opts.onlyMixed: only them (the teacher's mixed-set average).
  function completionsOf(qs, recs, opts) {
    const o = opts || {};
    const byQ = new Map(qs.map((q) => [q.id, q]));
    const groups = new Map();
    for (const r of recs || []) {
      if (!r || r.recorded === false || isPaper(r) || !byQ.has(r.questionId) || r.rung !== byQ.get(r.questionId).rung) continue;
      if (isMixed(r) ? !(o.mixed || o.onlyMixed) : o.onlyMixed) continue;
      const key = r.visit ? r.questionId + "|" + r.visit : r.first ? r.questionId + "|first" : null;
      if (!key) continue; // a retry from before EM5: not a time through of its own
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }
    const out = [];
    for (const list of groups.values()) {
      list.sort(byTime);
      const q = byQ.get(list[0].questionId);
      const parts = partsOfQuestion(q);
      const firstOf = new Map();
      for (const r of list) {
        const part = parts.length > 1 ? r.step : null;
        if (parts.includes(part) && !firstOf.has(part)) firstOf.set(part, r);
      }
      if (firstOf.size < parts.length) continue; // not finished
      const rs = [...firstOf.values()];
      if (rs.some((r) => r.pasteFlag)) continue; // decision 16: a paste-flagged answer doesn't count
      out.push({ questionId: q.id, visit: list[0].visit || null, t: Math.max(...rs.map((r) => Date.parse(r.at))),
        total: rs.reduce((s, r) => s + (Number(r.total) || 0), 0), max: rs.reduce((s, r) => s + (Number(r.max) || 0), 0),
        help: rs.some((r) => r.help), mixed: rs.some(isMixed) });
    }
    return out.sort((a, b) => a.t - b.t);
  }
  // Exam levels 1-4 (the rungs with several versions) have their own rule: PASSED the first time an attempt scores 100%;
  // MOVED ON after 3 attempts (a "Say it simply" attempt counts half, as above) if none of them scored 100%. Whichever
  // comes first fixes the outcome: a 100% after moving on is practice and doesn't change it. An attempt is one
  // completion (completionsOf: every part's first check, paste-flagged ones left out). Both outcomes are worked out from
  // the attempt records, as passedAt always was: nothing new is stored. Exam level 5 keeps the 80% window above (and
  // PASS_PCT, which Secured uses): it can't be "moved on" from, so it never counts as passed without the 80% rule.
  const LEVEL_ATTEMPTS = 3;
  function levelStatus(comps) {
    let used = 0, passedAt = null, movedOnAt = null;
    for (const c of comps) {
      used += c.help ? HELP_WEIGHT : 1;
      if (passedAt === null && c.max > 0 && c.total === c.max) passedAt = c.t;
      if (movedOnAt === null && used >= LEVEL_ATTEMPTS) movedOnAt = c.t;
    }
    const outcome = passedAt !== null && (movedOnAt === null || passedAt <= movedOnAt) ? "passed" : movedOnAt !== null ? "moved-on" : null;
    const last = comps.length ? comps[comps.length - 1] : null;
    return { rule: "level", outcome, passed: outcome === "passed", movedOn: outcome === "moved-on", finished: outcome !== null,
      passedAt: outcome === "passed" ? passedAt : null, movedOnAt: outcome === "moved-on" ? movedOnAt : null,
      done: Math.min(LEVEL_ATTEMPTS, used), attemptsLeft: outcome ? 0 : Math.ceil(LEVEL_ATTEMPTS - used), needed: LEVEL_ATTEMPTS,
      pct: last && last.max ? Math.round((100 * last.total) / last.max) : null, completions: comps.length };
  }
  // -> { passed, done (0-3, halves for help), pct (the current window's %, or null), needed: 3, completions }
  // Exam levels 1-4 also have: outcome ("passed", "moved-on" or null), movedOn, finished (passed or moved on), movedOnAt,
  // attemptsLeft (0-3, a half attempt counts as one). Exam level 5: movedOn is always false and finished = passed.
  function rungStatus(pack, n, recs) {
    const comps = completionsOf(questionsAt(pack, n), recs);
    if (n < 5) return levelStatus(comps);
    const windowTo = (i) => {
      let w = 0, t = 0, m = 0;
      for (let j = i; j >= 0 && w < PASS_COMPLETIONS; j--) { w += comps[j].help ? HELP_WEIGHT : 1; t += comps[j].total; m += comps[j].max; }
      return { done: w, ok: m > 0 && (100 * t) / m >= PASS_PCT, pct: m ? Math.round((100 * t) / m) : null };
    };
    // passedAt: the time of the latest completion that finished a passing window (the date a rung was last passed), else null.
    let passedAt = null;
    comps.forEach((c, i) => { const w = windowTo(i); if (w.done >= PASS_COMPLETIONS && w.ok) passedAt = c.t; });
    const passed = passedAt !== null;
    const last = comps.length ? windowTo(comps.length - 1) : { done: 0, pct: null };
    return { rule: "window", outcome: passed ? "passed" : null, passed, movedOn: false, finished: passed, passedAt, movedOnAt: null, done: Math.min(PASS_COMPLETIONS, last.done), attemptsLeft: null,
      pct: last.pct, needed: PASS_COMPLETIONS, completions: comps.length };
  }
  // Exam levels 1-4: "Passed", "Moved on", "Not started" or "1 of 3 attempts used"; exam level 5: "2 of 3 attempts done,
  // 85% so far" (decision 10). A half shows as ½.
  const halves = (x) => (Math.floor(x) || (x % 1 ? "" : "0")) + (x % 1 ? "½" : "");
  const rungStatusText = (st) => (st.passed ? "Passed" : st.movedOn ? "Moved on" : !st.completions ? "Not started"
    : st.rule === "level" ? halves(st.done) + " of " + st.needed + " attempts used" : halves(st.done) + " of " + st.needed + " attempts done, " + st.pct + "% so far");

  // What the finish panel says after an attempt on exam level n (1-4), from rungStatus (rs) and this attempt's completion
  // (c: { total, max, t }, or null if it wasn't recorded). state: "passed" (this attempt scored 100%), "moved-on" (this was
  // the third attempt), "open" (attempts left), "already-passed" or "already-moved-on" (an extra attempt, practice only).
  // score is the line shown above the text for the first two states; the text for "open" and the "already" states has it in.
  function levelFinish(n, rs, c) {
    const score = c ? "Score " + c.total + " of " + c.max + "." : "This attempt wasn't recorded, so your score and attempts don't change.";
    if (c && rs.passed && rs.passedAt === c.t) return { state: "passed", heading: "Exam level " + n + " passed", score, text: "Exam level " + n + " passed: 100% on this attempt." };
    if (c && rs.movedOn && rs.movedOnAt === c.t) return { state: "moved-on", heading: "Moving on", score, text: "You've used your 3 attempts. Moving on to exam level " + (n + 1) + "." };
    if (rs.finished) return { state: rs.passed ? "already-passed" : "already-moved-on", heading: "Exam level " + n + (rs.passed ? " passed" : ": moved on"), score: "",
      text: score + " " + (rs.passed ? "You already passed exam level " + n + "." : "You already moved on from exam level " + n + ".") + " More attempts are practice. They don't change this." };
    return { state: "open", heading: "Your score", score: "", text: score + " You have " + rs.attemptsLeft + " attempt" + (rs.attemptsLeft === 1 ? "" : "s") + " left. Get 100% to move on now, or you'll move on after your third attempt." };
  }
  // ---------- A pack's secured score (EM5, decision 21: secured.js's rule) ----------
  // A top pass is a full question of the pack (in the pack or a mixed set) at 80% or more first time through, with no
  // "Say it simply" and no paste flag. Two secure it at 100%; it fades 10 points a week to its floor; one more brings it
  // back. secured.js is loaded beside this file (the pages, teacher-api) or required (Node).
  const securedLib = () => (typeof self !== "undefined" && self.Secured) || (typeof globalThis !== "undefined" && globalThis.Secured) ||
    (typeof require === "function" ? require("./secured.js") : null);
  const topPassTimes = (pack, recs) => completionsOf(fullQuestionsOf(pack), recs, { mixed: true })
    .filter((c) => !c.help && c.max > 0 && (100 * c.total) / c.max >= PASS_PCT).map((c) => c.t);
  function packSecured(pack, recs, now) {
    const S = securedLib();
    const sec = S.fromPassTimes(topPassTimes(pack, recs), now);
    return Object.assign(sec, { band: sec.secured ? S.band(sec.score).label : null });
  }

  // ---------- A pack's status on the landing page and the teacher's grid (EM5) ----------
  // -> { rungs: [rungStatus 1-5], reached (highest rung passed), passed (rung 5 passed), firstUnpassed (1-5, or null),
  //      secured (packSecured), revisit (secured and under 100%), started, next (where Continue goes) }
  // Continue: Revisit goes to rung 5's question done least (decision 32); otherwise the first rung not passed (rung 5:
  // its question done least); a pack passed but not secured yet, rung 5; a secured pack at 100%, the pack page.
  function packStatus(pack, recs, opts) {
    const o = opts || {};
    const rungs = [1, 2, 3, 4, 5].map((n) => rungStatus(pack, n, recs));
    let reached = 0;
    rungs.forEach((s, i) => { if (s.passed) reached = i + 1; });
    const unpassed = rungs.findIndex((s) => !s.passed);
    const firstUnpassed = unpassed < 0 ? null : unpassed + 1;
    // firstOpen: the first exam level neither passed nor moved on from (exam level 5 is open until passed). Continue goes there.
    const unfinished = rungs.findIndex((s) => !s.finished);
    const firstOpen = unfinished < 0 ? null : unfinished + 1;
    const secured = packSecured(pack, recs, o.now);
    const revisit = !!(secured.secured && secured.score < 100);
    const rung5 = "#q/" + ((poolShown(pack, recs, o.visits)[0] || fullQuestionsOf(pack)[0]) || { id: "" }).id;
    const next = revisit ? rung5 : firstOpen && firstOpen < 5 ? "#pack/" + pack.id + "/" + rungsOf(pack)[firstOpen - 1].key
      : firstOpen === 5 || !secured.secured ? rung5 : "#pack/" + pack.id;
    const started = (recs || []).some((r) => r.recorded !== false && !isMixed(r) && !isPaper(r) && pack.questions.some((q) => q.id === r.questionId));
    // completed: the pack's top-level rung (5) is passed (the same rule as passed); completedAt: when it was last passed.
    return { rungs, reached, passed: rungs[4].passed, completed: rungs[4].passed, completedAt: rungs[4].passedAt, firstUnpassed, firstOpen, secured, revisit, started, next };
  }
  // "Passed", "Exam level 3 passed", "Moved on to exam level 3", "No exam level passed yet" or "Not started yet".
  const packStatusText = (st) => (st.passed ? "Passed" : st.reached ? "Exam level " + st.reached + " passed" : st.firstOpen > 1 ? "Moved on to exam level " + st.firstOpen
    : st.started ? "No exam level passed yet" : "Not started yet");

  // ---------- Nudges (EM5, decision 10). No blocks: every exam level stays open. ----------
  // Starting high: opening an exam level above the first one not finished (passed or moved on from).
  const startHighNudge = (status, n) => (status.firstOpen && n > status.firstOpen
    ? { rung: status.firstOpen, text: "You haven't passed exam level " + status.firstOpen + " yet. It might help to start there." } : null);
  // Doing badly: a first attempt (a completion) under 50% on exam level n suggests exam level n − 1 (if there is one).
  const lowNudge = (n, total, max) => (max > 0 && (100 * total) / max < LOW_PCT ? { rung: n > 1 ? n - 1 : null, text: n > 1 ? "Try exam level " + (n - 1) + " first." : "Have another look at the Pythons and Ladders level for this topic." } : null);

  // ---------- "Not done yet" warning (EM5, decision 1) ----------
  // A pack's pnl ([{ unit, levels }]): the Pythons and Ladders unit and level where its construct is first taught (the
  // first of levels). units: the student's main-site progress (Store.loadProgress(id).units: { unit: { level,
  // placement } }). A unit not started, or whose placement isn't done, hasn't reached any level.
  // -> [{ unit, level, title, text }] for each one not reached. Curriculum gives the unit titles (else the unit id).
  function pnlWarnings(pack, units, Curriculum) {
    const out = [];
    for (const e of (pack && pack.pnl) || []) {
      const level = Math.min(...(e.levels || [1]));
      const st = (units || {})[e.unit];
      const placed = st && !(st.placement && ["pending", "in-progress"].includes(st.placement.status));
      if (placed && Number(st.level) >= level) continue;
      const u = Curriculum && Curriculum.UNITS ? Curriculum.UNITS.find((x) => x.id === e.unit) : null;
      const title = (u && u.title) || e.unit;
      out.push({ unit: e.unit, level, title, text: "You haven't done " + title + " (Pythons and Ladders level " + level + ") yet. You can still try this exam set." });
    }
    return out;
  }

  // ---------- The landing page's sections (EM5) ----------
  // Blocks: the block packs in teaching order; Putting blocks together: the combination packs (C1-C8) in pack order.
  // Next up: the first pack, in that order, that isn't passed.
  // The tiers and the combinations, as a student or teacher sees them (the ids tier1-3, together and the block tier numbers stay).
  const TIER_NAMES = { 1: "Core", 2: "Common", 3: "Curveball" };
  function landingSections(data, packs, recs) {
    const blockPacks = (data.teachingOrder || []).map((b) => packs.find((p) => kindOf(p) === "block" && p.blocks[0] === b)).filter(Boolean);
    const combos = packs.filter((p) => kindOf(p) === "combination");
    const order = blockPacks.concat(combos);
    const next = order.find((p) => !rungStatus(p, 5, recs).passed) || null;
    // groups (for the collapsible sections): the block packs by the block's tier (in teaching order), then the combinations.
    const tierOf = (p) => ((data.blocks || []).find((b) => b.id === p.blocks[0]) || {}).tier;
    const groups = [1, 2, 3].map((t) => ({ id: "tier" + t, title: TIER_NAMES[t], packs: blockPacks.filter((p) => tierOf(p) === t) }))
      .concat([{ id: "together", title: "Combinations", packs: combos }]).filter((g) => g.packs.length)
      .map((g) => Object.assign(g, { complete: g.packs.filter((p) => rungStatus(p, 5, recs).passed).length }));
    return { blocks: blockPacks, combinations: combos, nextUp: next ? next.id : null, groups };
  }

  // ---------- Mixed sets (EM5; decisions 11 and 19) ----------
  // The rung 5 questions a set can use for the chosen blocks: each chosen block's own live pack, and every live
  // combination pack whose blocks are all chosen. -> [{ q, pack }]
  function mixedCandidates(data, chosen) {
    const set = new Set(chosen || []);
    const out = [];
    for (const p of livePacks(data.packs)) {
      const ok = kindOf(p) === "block" ? set.has(p.blocks[0]) : p.blocks.every((b) => set.has(b));
      if (ok) for (const q of fullQuestionsOf(p)) out.push({ q, pack: p });
    }
    return out;
  }
  const TIER_WEIGHT = { 1: 3, 2: 2, 3: 1 }; // tier 1 comes up more often than tier 2, and tier 2 more than tier 3
  // A set of `size` questions: the least-done first (doneCount, decision 32), and among those a random pick weighted
  // by tier (a block pack its block's tier, a combination pack its blocks' lowest). At least one core-combination (C1)
  // question every time: added (and said so, addedCore) when the chosen blocks don't cover C1. rand: () => 0-1.
  // -> { questions: [question ids], addedCore, short (fewer questions than asked for) }
  // opts (paper practice): seen: { question id: true } of the model answers already opened, picked only when nothing
  // else is left (marks for them can't be recorded, decision 9); forceCore false: no core combination is forced (a set
  // of one question, which would otherwise always be the core combination whatever blocks were chosen).
  function pickMixed(data, chosen, size, recs, visits, rand, opts) {
    const o = opts || {};
    const forceCore = o.forceCore !== false;
    const rnd = rand || Math.random;
    const tierOfBlock = (id) => ((data.blocks || []).find((b) => b.id === id) || {}).tier || 3;
    const weight = (c) => TIER_WEIGHT[kindOf(c.pack) === "block" ? tierOfBlock(c.pack.blocks[0]) : Math.min(...c.pack.blocks.map(tierOfBlock))] || 1;
    let pool = mixedCandidates(data, chosen);
    const core = forceCore ? livePacks(data.packs).find((p) => p.id === CORE_PACK) || null : null;
    const coverCore = pool.some((c) => c.pack.id === CORE_PACK);
    if (core && !coverCore) pool = pool.concat(fullQuestionsOf(core).map((q) => ({ q, pack: core })));
    const done = (c) => doneCount(c.q, recs, visits) + (o.seen && o.seen[c.q.id] ? 100000 : 0);
    const picked = [];
    const left = pool.slice();
    while (picked.length < size && left.length) {
      const least = Math.min(...left.map(done));
      const tier = left.filter((c) => done(c) === least);
      let x = rnd() * tier.reduce((s, c) => s + weight(c), 0);
      let choice = tier[tier.length - 1];
      for (const c of tier) { x -= weight(c); if (x < 0) { choice = c; break; } }
      picked.push(choice);
      left.splice(left.indexOf(choice), 1);
    }
    if (core && picked.length && !picked.some((c) => c.pack.id === CORE_PACK)) {
      const coreLeft = left.filter((c) => c.pack.id === CORE_PACK).sort((a, b) => done(a) - done(b))[0];
      if (coreLeft) picked[picked.length - 1] = coreLeft;
    }
    return { questions: picked.map((c) => c.q.id), addedCore: !!core && !coverCore && picked.some((c) => c.pack.id === CORE_PACK), short: picked.length < size };
  }
  // ---------- "Practise my weak spots" ----------
  // A block's score: the leaderboard's own rule (countedFirsts: the first attempt at each question, auto-marked points
  // only, paste-flagged left out, "Say it simply" at half; paper practice never) over the full questions of the block's
  // own exam set. It qualifies with 2 or more such questions. Lowest first; a tie goes to the one done longest ago.
  // -> [{ block, packId, pct, scored, possible, questions, last }]
  const WEAK_MIN_QUESTIONS = 2;
  const WEAK_MIN_BLOCKS = 3;
  const WEAK_SIZE = 5;
  function weakRanking(data, recs) {
    const order = data.teachingOrder || [];
    const out = [];
    for (const p of livePacks(data.packs)) {
      if (kindOf(p) !== "block") continue;
      const ids = new Set(fullQuestionsOf(p).map((q) => q.id));
      const mine = (recs || []).filter((r) => r && r.recorded !== false && !isPaper(r) && r.rung === 5 && ids.has(r.questionId));
      const counted = countedFirsts(mine);
      if (counted.length < WEAK_MIN_QUESTIONS) continue;
      const scored = counted.reduce((s, x) => s + x.scored, 0), possible = counted.reduce((s, x) => s + x.possible, 0);
      out.push({ block: p.blocks[0], packId: p.id, pct: (100 * scored) / possible, scored, possible, questions: counted.length,
        last: Math.max(...mine.map((r) => Date.parse(r.at))) });
    }
    return out.sort((a, b) => a.pct - b.pct || a.last - b.last || order.indexOf(a.block) - order.indexOf(b.block));
  }
  // A set of 5: one core-combination question, and four from the three weakest blocks in turn (so each of the three has
  // one and the weakest two), each block's least-done first. null while fewer than 3 blocks qualify.
  // -> { questions: [question ids], blocks: [the three], short }
  function pickWeak(data, recs, visits, rand) {
    const rnd = rand || Math.random;
    const ranked = weakRanking(data, recs);
    if (ranked.length < WEAK_MIN_BLOCKS) return null;
    const live = livePacks(data.packs);
    const leastFirst = (list) => list.map((q) => ({ q, done: doneCount(q, recs, visits), r: rnd() })).sort((a, b) => a.done - b.done || a.r - b.r).map((x) => x.q.id);
    const core = live.find((p) => p.id === CORE_PACK);
    const coreIds = core ? leastFirst(fullQuestionsOf(core)).slice(0, 1) : [];
    const weakest = ranked.slice(0, WEAK_MIN_BLOCKS);
    const queues = weakest.map((x) => leastFirst(fullQuestionsOf(live.find((p) => p.id === x.packId))));
    const picked = [];
    while (picked.length < WEAK_SIZE - coreIds.length && queues.some((q) => q.length)) {
      for (const q of queues) if (q.length && picked.length < WEAK_SIZE - coreIds.length) picked.push(q.shift());
    }
    // Shuffled, so the order doesn't say which block is weakest.
    const questions = picked.concat(coreIds).map((id) => ({ id, r: rnd() })).sort((a, b) => a.r - b.r).map((x) => x.id);
    return { questions, blocks: weakest.map((x) => x.block), short: questions.length < WEAK_SIZE };
  }

  // ---------- Paper practice: what the student marks their own answer by ----------
  // The question's marking guidance, in words for a student: notes about how the marker or its tests work are left out,
  // references (decisions, examiners' reports) removed, and a mark point's code (MP2) becomes "mark 2".
  // A bracket (one more inside it allowed) that only cites where a rule came from.
  const bracket = (words) => new RegExp("\\s*\\((?:[^()]|\\([^()]*\\))*?(?:" + words + ")(?:[^()]|\\([^()]*\\))*\\)", "gi");
  const REFERENCES = bracket("decision|\\bOCR\\b|\\bER\\b|\\b20[12]\\d\\b|\\bbatch\\b|mark scheme");
  const SLIP_ASIDES = bracket("\\b[MB]P\\d|follows? through|decision|\\bOCR\\b|\\bER\\b|\\b20[12]\\d\\b");
  const MARKER_TALK = /\btests?\b|\bby running\b|\bjudged\b|\bmarker\b|\bswaps?\b|\bstructure\b|\bthe brief\b/i;
  const markNames = (q, s) => s.replace(/\b[MB]P(\d+)\b/g, (m, n) => { const i = (q.markPoints || []).findIndex((p) => p.id === m); return "mark " + (i >= 0 ? i + 1 : n); })
    .replace(/^mark /, "Mark ");
  function studentGuidance(q) {
    return (q.guidance || []).map((g) => String(g).replace(REFERENCES, "").split(/(?<=[.!?])\s+(?=[A-Za-z"(])/)
      .filter((s) => !MARKER_TALK.test(s)).map((s) => markNames(q, s)).join(" ").trim()).filter(Boolean);
  }
  // "Check yourself for these slips": each named mistake that loses a mark on this question (its test answers name
  // them), with the feedback line the marker would give. -> [{ id, what, feedback }]
  function slipsFor(q) {
    const seen = new Set();
    const out = [];
    for (const t of q.testAnswers || []) {
      if (!t.mistake || seen.has(t.mistake)) continue;
      const lost = (q.markPoints || []).find((m) => t.expected && t.expected[m.id] === 0);
      if (!lost) continue;
      seen.add(t.mistake);
      const named = t.misconception && t.misconception[lost.id];
      const what = String(t.what || "").replace(SLIP_ASIDES, "").trim();
      out.push({ id: t.mistake, what: markNames(q, what), feedback: (named && lost.misconceptions && lost.misconceptions[named]) || lost.feedback });
    }
    return out;
  }

  // ---------- "Something wrong with this question?" ----------
  const REPORT_KINDS = [["wording", "Wording or a character looks wrong"], ["mark", "The mark or feedback looks wrong"],
    ["unclear", "The question doesn't make sense"], ["other", "Something else"]];
  const REPORT_NOTE_MAX = 300;

  // A mixed set's score at the end: each question's first try in the set, added up. -> { total, max }
  function mixedScore(recs, setId) {
    const firsts = new Map();
    for (const r of (recs || []).filter((x) => x.recorded !== false && isMixed(x) && x.setId === setId).sort(byTime)) if (!firsts.has(r.questionId)) firsts.set(r.questionId, r);
    const list = [...firsts.values()];
    // A paste-flagged answer counts nothing (decision 16).
    return { total: list.reduce((s, r) => s + (r.pasteFlag ? 0 : Number(r.total) || 0), 0), max: list.reduce((s, r) => s + (Number(r.max) || 0), 0), answered: list.length };
  }
  // A student's mixed-set average (the teacher's page): their mixed-set questions' first tries, as a %. -> { pct, count }
  function mixedAverage(packs, recs) {
    const comps = completionsOf((packs || []).flatMap(fullQuestionsOf), recs, { onlyMixed: true });
    const max = comps.reduce((s, c) => s + c.max, 0);
    return { pct: max ? Math.round((100 * comps.reduce((s, c) => s + c.total, 0)) / max) : null, count: comps.length };
  }

  // ---------- A class's Exam Mode numbers (EM2's teacher page, EM3's reports and export) ----------
  // students: [{ nickname, recs }], each student's records as this page keeps them (on the server, X.fromServerRow of
  // their exam_attempts rows). One rule for teacher-api's overview and the teacher view's Reports and export:
  //   students: [{ nickname, packs: { packId: { reached, started, full_tried, full_count, first_pct, best_pct, paste_flagged } } }]
  //     (reached by the landing card's rule; first and best on the pack's full questions, as %, paste flags left out);
  //   average: { packId: { reached, first_pct, best_pct, students } } (reached over every student; the % over those with
  //     a full-question score);
  //   missed: [{ pack_id, question_id, students, points: [{ id, missed, pct }], always_true }] for each full question:
  //     from each student's first attempt (none if that attempt was paste-flagged), most missed first;
  //   help: [{ pack_id, question_id, rungs, attempts, self_pct, help_pct }] per question with attempts.
  const pctOf = (n, d) => (d ? Math.round((100 * n) / d) : null);
  // EM5: reached is the highest rung PASSED, passed is rung 5 passed, tried the highest rung tried; secured is the pack's
  // secured score and band (packSecured: the same rule the student's landing card uses); each student has mixed_pct and
  // mixed_count (their mixed-set questions' first tries). now: for the secured score (default now).
  function classOverview(packs, students, now) {
    const byTime = (a, b) => Date.parse(a.at) - Date.parse(b.at);
    // Paper practice is self-marked: counted per student here, and left out of every other number on the page.
    const paperCounts = students.map((s) => (s.recs || []).filter((r) => r.recorded !== false && isPaper(r)).length);
    students = students.map((s) => Object.assign({}, s, { recs: (s.recs || []).filter((r) => !isPaper(r)) }));
    const out = students.map((s, i) => {
      const packsOut = {};
      for (const p of packs) {
        const g = packProgress(p, s.recs);
        const sec = packSecured(p, s.recs, now);
        packsOut[p.id] = { reached: g.reached, passed: g.passed, tried: g.tried, started: g.started, full_tried: g.fullTried, full_count: g.fullCount,
          first_pct: g.first ? pctOf(g.first.total, g.first.max) : null, best_pct: g.best ? pctOf(g.best.total, g.best.max) : null, paste_flagged: g.pasteFlagged,
          secured: sec.secured ? sec.score : null, band: sec.band };
      }
      const mx = mixedAverage(packs, s.recs);
      return { nickname: s.nickname, packs: packsOut, mixed_pct: mx.pct, mixed_count: mx.count, paper_count: paperCounts[i] };
    });
    const mean = (list) => (list.length ? Math.round((10 * list.reduce((a, b) => a + b, 0)) / list.length) / 10 : null);
    const average = {};
    for (const p of packs) {
      const cells = out.map((s) => s.packs[p.id]);
      const firsts = cells.filter((c) => c.first_pct != null), bests = cells.filter((c) => c.best_pct != null);
      average[p.id] = { reached: mean(cells.map((c) => c.reached)), first_pct: firsts.length ? Math.round(mean(firsts.map((c) => c.first_pct))) : null,
        best_pct: bests.length ? Math.round(mean(bests.map((c) => c.best_pct))) : null, students: cells.length, passed: cells.filter((c) => c.passed).length,
        // How many students have passed each rung, 1 to 5 (the landing card's rule, rungStatus).
        rung_passed: [1, 2, 3, 4, 5].map((n) => students.filter((s) => rungStatus(p, n, s.recs).passed).length) };
    }
    const missed = [];
    for (const p of packs) {
      for (const q of fullQuestionsOf(p)) {
        const firsts = [];
        for (const s of students) {
          const mine = s.recs.filter((r) => r.recorded !== false && r.questionId === q.id && r.rung === 5).sort(byTime);
          const f = mine.find((r) => r.first) || mine[0];
          if (f && !f.pasteFlag) firsts.push(f);
        }
        const points = q.markPoints.map((m) => {
          const n = firsts.filter((f) => (f.points || []).some((x) => x.id === m.id && x.awarded === 0)).length;
          return { id: m.id, missed: n, pct: pctOf(n, firsts.length) };
        }).sort((a, b) => (b.pct || 0) - (a.pct || 0) || (a.id < b.id ? -1 : 1));
        missed.push({ pack_id: p.id, question_id: q.id, students: firsts.length, points, always_true: firsts.filter((f) => (f.notes || []).includes(ALWAYS_TRUE_NOTE)).length });
      }
    }
    const help = [];
    for (const p of packs) {
      for (const q of p.questions) {
        const mine = students.flatMap((s) => s.recs.filter((r) => r.recorded !== false && r.questionId === q.id));
        if (!mine.length) continue;
        const pts = mine.flatMap((r) => r.points || []);
        help.push({ pack_id: p.id, question_id: q.id, rungs: [...new Set(mine.map((r) => r.rung))].sort(), attempts: mine.length,
          self_pct: pctOf(pts.filter((x) => x.how !== "auto").length, pts.length), help_pct: pctOf(mine.filter((r) => r.help).length, mine.length) });
      }
    }
    const mixedList = out.filter((s) => s.mixed_pct != null);
    return { students: out, average, missed, help, mixed_average: mixedList.length ? Math.round(mean(mixedList.map((s) => s.mixed_pct))) : null };
  }

  // ---------- The Exam Mode leaderboard (EM3; decisions 8, 9, 14, 16) ----------
  // What counts, for each student: the FIRST attempt at each question and rung (each rung 1 part and rung 4 step on its
  // own); retries never. Only its auto-marked points, in the marks scored and the marks possible (self-marked ones are
  // left out of both). A paste-flagged first attempt counts for nothing. A first attempt with "Say it simply" used
  // counts its marks scored at 50%, its marks possible in full. A question with no auto-marked point isn't counted.
  // -> [{ t (ms), scored, possible }]
  const DAY_MS = 86400000;
  const BOARD_MIN_QUESTIONS = 5;
  function countedFirsts(recs) {
    const groups = new Map();
    for (const r of recs || []) {
      if (r.recorded === false || isPaper(r)) continue;
      const k = r.questionId + "|" + r.rung + "|" + (r.step == null ? "" : r.step);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(r);
    }
    const out = [];
    for (const list of groups.values()) {
      list.sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || (a.attempt || 0) - (b.attempt || 0));
      const f = list.find((a) => a.first) || list[0];
      if (f.pasteFlag) continue;
      const auto = (f.points || []).filter((p) => p.how === "auto");
      if (!auto.length) continue;
      const got = auto.filter((p) => p.awarded === 1).length;
      out.push({ t: Date.parse(f.at), scored: f.help ? got / 2 : got, possible: auto.length });
    }
    return out;
  }
  // Two boards for a class. students: [{ nickname, recs, me }]. A student appears once they have at least 5 counted
  // questions in the board's window. Average % correct: all time, 100 × scored ÷ possible, rounded. Most improved: the
  // average % in the last 7 days minus the 7 days before (at least 5 questions in each), rounded. Ties share a place
  // (1, 2, 2, 4). -> { average: [{ place, nickname, score, me }], improved: [...], min }
  function examBoards(students, now) {
    const at = now == null ? Date.now() : now;
    const pc = (list) => (100 * list.reduce((s, x) => s + x.scored, 0)) / list.reduce((s, x) => s + x.possible, 0);
    const rows = (students || []).map((s) => {
      const c = countedFirsts(s.recs).filter((x) => x.t <= at);
      const last = c.filter((x) => x.t > at - 7 * DAY_MS), prev = c.filter((x) => x.t > at - 14 * DAY_MS && x.t <= at - 7 * DAY_MS);
      return { nickname: s.nickname, me: !!s.me, average: c.length >= BOARD_MIN_QUESTIONS ? Math.round(pc(c)) : null,
        improved: last.length >= BOARD_MIN_QUESTIONS && prev.length >= BOARD_MIN_QUESTIONS ? Math.round(pc(last) - pc(prev)) : null };
    });
    const rank = (key) => {
      const list = rows.filter((r) => r[key] != null).sort((a, b) => b[key] - a[key] || a.nickname.localeCompare(b.nickname));
      let place = 0;
      return list.map((r, i) => { if (i === 0 || r[key] !== list[i - 1][key]) place = i + 1; return { place, nickname: r.nickname, score: r[key], me: r.me }; });
    };
    return { average: rank("average"), improved: rank("improved"), min: BOARD_MIN_QUESTIONS };
  }
  // "+12", "−3" or "0", as the Most improved board shows it.
  const improvedText = (n) => (n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0");

  // ---------- The tutorial, shown on the first visit (EM1b, decision 21): blocks, bullets → mark points, riders ----------
  const TUTORIAL = [
    { id: "blocks", title: "Exam questions are built from building blocks",
      // decision 23 (EM1c): the plain-job-first layout, with B8 as the example (drawn from exam-mode.json by the page).
      html: "<p>The programming questions in Paper 2 are built from a small set of <strong>building blocks</strong>, such as storing what the user types, a loop, or a running total.</p>" +
        "<p>Each building block has a title saying what the code does, and examples of question wording that tell you the building block is needed. For example:</p>" +
        "<div class=\"em-tutorial-block\" data-block-example=\"B8\"></div>" +
        "<p>The Building blocks page, in the menu above, shows all 17.</p>" },
    { id: "marks", title: "Each bullet earns marks",
      html: "<p>The bullets in a question become the <strong>marks</strong> in the mark scheme. The examiner gives each mark they can see in your answer, even if other parts of it are wrong.</p>" +
        "<div class=\"em-example\"><p><strong>Bullet:</strong> adds the minutes to a running total</p><p><strong>Mark:</strong> Adds the minutes to the total (<code>total = total + minutes</code>)</p></div>" +
        "<p>So answer every bullet. A program that only does some of them still earns those marks.</p>" },
    { id: "riders", title: "Read the lines around the bullets",
      html: "<p>The lines before and after the bullets (the <strong>riders</strong>) tell you how you may answer.</p>" +
        "<ul><li><strong>\"Write an algorithm\"</strong>: code, pseudocode or a flowchart all get marks.</li>" +
        "<li><strong>\"You must use either: OCR Exam Reference Language, or a high-level programming language that you have studied.\"</strong>: code only. Pseudocode in English or a flowchart gets no marks.</li></ul>" +
        "<p>Questions are shown in OCR Exam Reference Language (ERL), as in the exam. In Exam Mode you always answer in Python.</p>" },
    { id: "rungs", title: "How an exam set works",
      html: "<p>Each exam set practises one combination of building blocks in five exam levels. Each exam level is set somewhere different, so you can't copy from the one before.</p>" +
        "<ol><li><strong>Decode</strong>: pick the line of code each bullet needs, then mark two answers like an examiner.</li>" +
        "<li><strong>Put in order</strong>: put the lines of an answer in order.</li><li><strong>Fill the gaps</strong>: complete a program.</li>" +
        "<li><strong>One bullet at a time</strong>: build an answer step by step. You can run your code.</li>" +
        "<li><strong>Full questions</strong>: exam-style, marked point by point. No Run button.</li></ol>" +
        "<p>An exam set that practises one building block has its own five exam levels: <strong>Spot it</strong>, <strong>Read the ERL</strong>, <strong>Complete</strong> an algorithm, <strong>Fix</strong> a line with an error, and <strong>Write</strong> full questions.</p>" +
        "<p>In exam levels 1 to 4, score 100% on an attempt to pass that exam level. If you don't, you move on to the next exam level after your third attempt. Each new attempt is a different version. Exam level 5 is passed with 80% or more first time across 3 attempts.</p>" +
        "<p>The landing page groups the exam sets by how often a building block comes up in the exam: <strong>Core</strong>, <strong>Common</strong> and <strong>Curveball</strong>. <strong>Combinations</strong> put several building blocks together.</p>" +
        "<p>\"Say it simply\" gives the question in plain English. Each use is recorded. After a full question you can retry, see the model answer (after that, your tries aren't recorded) or move on.</p>" },
  ];

  // ---------- Rungs 1-4: get it wrong and move on (EM3, decision 27) ----------
  // Each step (rung 1's two parts, rung 2, rung 3, each rung 4 step) has a state. After the first check, right or wrong,
  // the student gets Try again, Show answer and Next; Next stays off until that first check. The first check is the one
  // that counts (decision 13): later checks are recorded as retries until the answer is shown, then not at all (decision
  // 9), and "Try this step again" from the rung's summary is practice, never recorded.
  //   shownBefore: the answer was shown on an earlier visit (its exam_model_seen is already saved).
  const freshStep = (shownBefore) => ({ tries: 0, firstOk: null, ok: false, shown: false, shownBefore: !!shownBefore, practice: false });
  const afterCheck = (st, ok) => Object.assign({}, st, { tries: st.tries + 1, firstOk: st.firstOk === null ? !!ok : st.firstOk, ok: !!ok });
  const afterShow = (st) => Object.assign({}, st, { shown: true, ok: true });
  const stepRecorded = (st) => !st.shown && !st.shownBefore && !st.practice;
  const nextEnabled = (st) => st.tries > 0;
  const nextFillsIn = (st) => !st.ok;            // Next on a wrong step puts the correct version in first
  const triesNote = (st) => (st.ok && !st.shown && st.tries > 1 ? "Correct on try " + st.tries : ""); // for the student only
  const needsAnotherLook = (st) => st.shown || st.firstOk === false; // listed in the rung's summary
  // Show answer is recorded with exam_model_seen. Its task_id names the question, the rung and the step (not just the
  // question, which on the server blocks every later try at the whole question: the full questions' model answer).
  const shownId = (qid, rung, step) => qid + "-r" + rung + (step != null ? "-s" + step : "");
  // Rung 3's answers, read from the rung question's model program (each line of the gapped code against the model's).
  function gapAnswers(fill, model) {
    const lines = String(model).split("\n").map((l) => l.replace(/\s+$/, ""));
    const out = [];
    let from = 0;
    for (const tl of fill.code.split("\n")) {
      if (!tl.includes("____")) continue;
      const re = new RegExp("^" + tl.split("____").map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(.+?)") + "$");
      let m = null;
      for (let i = from; i < lines.length && !m; i++) { m = re.exec(lines[i]); if (m) from = i + 1; }
      if (!m) return null;
      out.push(...m.slice(1));
    }
    return out.length === fill.gaps.length ? out : null;
  }
  // Rung 4: the lines a step adds to the working code before it (what to write, for the feedback).
  function addedLines(before, after) {
    const left = String(before || "").split("\n");
    return String(after).split("\n").filter((l) => { const i = left.indexOf(l); if (i >= 0) { left.splice(i, 1); return false; } return l.trim() !== ""; });
  }

  // ---------- The class switch (EM2, decisions 1 and 15) ----------
  // A class's exam_mode setting: true or false when a teacher has set it, null to follow the stage (on for GCSE, off for
  // KS3 and A-level). The same rule as public.exam_mode_effective in migration 0021; student-api and teacher-api use
  // this one (exam-server.js), and tests check the two agree for every stage and setting.
  const examModeOn = (stage, setting) => (typeof setting === "boolean" ? setting : (stage || "gcse") === "gcse");

  // ---------- Saving to the server (EM2, backend mode) ----------
  // The note recorded when the marker named the always-true loop test (decision 21): the teacher's page counts it.
  const ALWAYS_TRUE_NOTE = "always-true-condition";
  // A record as this page keeps it -> a row for student-api add_exam_attempts (the exam_attempts table's columns).
  // A point the student hasn't checked yet ("check yourself") goes as { awarded: null, status: "self" }. total and
  // auto_total are worked out from the points, as the server checks them. code is only sent when marks were lost.
  function toServerRow(rec, packId, code) {
    const points = (rec.points || []).map((p) => ({ id: p.id, awarded: p.awarded === 1 ? 1 : p.awarded === 0 ? 0 : null, status: p.how === "auto" ? "auto" : "self" }));
    const auto = points.filter((p) => p.status === "auto");
    const sum = (list) => list.reduce((s, p) => s + (p.awarded || 0), 0);
    const row = { record_id: rec.id, timestamp: rec.at, pack_id: packId, question_id: rec.questionId, rung: rec.rung, step: rec.step == null ? null : rec.step,
      attempt_number: rec.attempt || 1, first: !!rec.first, points, total: sum(points), max: rec.max, auto_total: sum(auto), auto_max: auto.length,
      notes: (rec.notes || []).filter((n) => /^[a-z0-9-]{1,40}$/.test(n)).slice(0, 10), help_used: !!rec.help, paste_flag: !!rec.pasteFlag };
    if (typeof code === "string" && code && row.total < row.max) row.student_code = code;
    if (rec.assignmentId) row.assignment_id = rec.assignmentId; // an attempt on a class assignment (EM3)
    // EM5 (migration 0022): which time through it was (rung passing counts a visit's first checks), and a mixed set's.
    if (typeof rec.visit === "string" && /^v-[a-z0-9-]{1,40}$/.test(rec.visit)) row.visit_id = rec.visit;
    if (isMixed(rec)) row.set_kind = MIXED_SET;
    if (isPaper(rec)) row.notes = [PAPER_NOTE];
    return row;
  }
  // A row from student-api get_exam_progress -> a record as this page keeps it (rung 4: stepsTotal, the steps it has).
  function fromServerRow(r, stepsTotal) {
    const rec = { id: r.record_id, at: new Date(r.timestamp).toISOString(), packId: r.pack_id, questionId: r.question_id, rung: r.rung, attempt: r.attempt_number,
      first: !!r.first, recorded: true, queued: true, total: r.total, max: r.max, autoTotal: r.auto_total,
      points: (r.points || []).map((p) => ({ id: p.id, awarded: p.awarded, how: p.status === "auto" ? "auto" : p.awarded == null ? "unsure" : "self" })),
      help: !!r.help_used, notes: r.notes || [], pasteFlag: !!r.paste_flag };
    if (r.step != null) rec.step = r.step;
    if (r.rung === 4 && stepsTotal) rec.stepsTotal = stepsTotal;
    if (r.assignment_id) rec.assignmentId = r.assignment_id;
    if (r.visit_id) rec.visit = r.visit_id;
    if (r.set_kind === MIXED_SET) rec.set = MIXED_SET;
    if ((r.notes || []).includes(PAPER_NOTE)) rec.set = PAPER_SET;
    return rec;
  }
  // Every Exam Mode question an assignment can hold, in the picker's order: for each live pack (a draft pack is for the
  // teacher's Preview only), rungs 1-4 (every variant, each its own question) then the full questions.
  // -> [{ id, packId, rung, variant, title, label }] (EM3; EM4: variants and the pack's own rung names)
  function assignableQuestions(packs) {
    const out = [];
    for (const p of livePacks(packs)) {
      for (let n = 1; n <= 4; n++) {
        const list = questionsAt(p, n);
        for (const q of list) out.push({ id: q.id, packId: p.id, rung: n, variant: q.variant || null, title: q.title,
          label: "Exam level " + n + ": " + rungName(p, n) + " – " + q.title + (list.length > 1 && q.variant ? " (version " + q.variant + ")" : "") });
      }
      for (const q of fullQuestionsOf(p)) out.push({ id: q.id, packId: p.id, rung: 5, variant: null, title: q.title, label: (kindOf(p) === "block" ? "Write" : "Full question") + " – " + q.title });
    }
    return out;
  }
  // The rung a question is used on (1-4: one of the rung's variants; 5: a full question), or 0 if it isn't one.
  const rungOfQuestion = (packs, qid) => { const a = assignableQuestions(packs).find((x) => x.id === qid); return a ? a.rung : 0; };
  // ---------- An assignment's Exam Mode items (EM3b, decision 29) ----------
  // The parts an item has to have done: rung 1's two parts, a combination pack's rung 4 steps (by number), one for every
  // other rung and a full question (null; a block pack's Fix is one check). [] for an id that isn't an Exam Mode question.
  function itemParts(packs, qid) {
    const item = assignableQuestions(packs).find((x) => x.id === qid);
    if (!item) return [];
    if (item.rung === 1) return [1, 2];
    const q = questionOf(packs, qid);
    if (item.rung === 4 && q && q.activity && q.activity.steps) return q.activity.steps.map((s) => s.n);
    return [null];
  }
  // Whether an assignment's Exam Mode question is done: every part of it has a recorded try saved with this assignment,
  // or had its answer shown (a shown part's later tries aren't recorded, decision 9). recs: the student's records as
  // exam.js keeps them; seen: { id: true } of the answers shown (exam_model_seen task ids: shownId for rungs 1-4, the
  // question's id for a full question's model answer).
  function assignmentItemDone(packs, qid, recs, aid, seen) {
    const rung = rungOfQuestion(packs, qid);
    const parts = itemParts(packs, qid);
    if (!parts.length) return false;
    const mine = (recs || []).filter((r) => r && r.recorded !== false && r.assignmentId === aid && r.questionId === qid && r.rung === rung);
    const shown = (s) => !!(seen && seen[rung === 5 ? qid : shownId(qid, rung, s)]);
    return parts.every((s) => shown(s) || mine.some((r) => (s == null ? r.step == null : r.step === s)));
  }
  // An assignment's items in the teacher's order: [{ id, exam (an Exam Mode item, from assignableQuestions) or null }].
  function assignmentItems(packs, taskIds) {
    const exam = assignableQuestions(packs);
    return (taskIds || []).map((id) => ({ id, exam: exam.find((x) => x.id === id) || null }));
  }
  // The ids of an assignment's Exam Mode questions that are done (the server's list, from student-api get_progress,
  // joined with this browser's own records, so an answer not yet sent still counts).
  function examDoneIds(packs, assignment, recs, seen) {
    const server = new Set((assignment && assignment.exam_done) || []);
    return assignmentItems(packs, assignment && assignment.task_ids).filter((x) => x.exam && (server.has(x.id) || assignmentItemDone(packs, x.id, recs, assignment.id, seen))).map((x) => x.id);
  }
  // This browser's records and the server's, one of each id (this browser's copy is kept: it may have a self-check
  // the server hasn't had yet), oldest first.
  function mergeRecords(local, server) {
    const have = new Set((local || []).map((a) => a.id));
    return (local || []).concat((server || []).filter((a) => !have.has(a.id))).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  }

  return { DATA_VERSION, DATA_URL, RULES, MARKER_MISTAKES, NOTE_TEXT, numbersIn, sortedOptions, markBullets, sortedReasons, markExaminer, gapRight, checkGaps, gapWhy, completeAnswers, fillCode, runPasses, testProgram,
    toErl, toErlLine, toErlMapped, erlOpts, numberedLines, splitArgs, squash, fillErl, hasForEach, FOREACH_NOTE, FILE_NOTE, pythonOnlyNote,
    RUNG_SETS, kindOf, rungsOf, rungName, rungNameOf, isLive, livePacks, packOfQuestion, questionOf, questionsAt, doneCount, pickVariant, poolShown, stepsTotalOf,
    normTyped, typedRight, readShown, readOptions, markRead, withLine, fixPlan, markFix, fixedCode,
    scoreSummary, packProgress, fullQuestionsOf, TUTORIAL, STORAGE_PREFIX, RUNG_NAMES, RUNG_KEYS,
    examModeOn, ALWAYS_TRUE_NOTE, toServerRow, fromServerRow, mergeRecords,
    freshStep, afterCheck, afterShow, stepRecorded, nextEnabled, nextFillsIn, triesNote, needsAnotherLook, shownId, gapAnswers, addedLines,
    classOverview, countedFirsts, examBoards, improvedText, BOARD_MIN_QUESTIONS, assignableQuestions, rungOfQuestion,
    itemParts, assignmentItemDone, assignmentItems, examDoneIds,
    // EM5
    PASS_PCT, PASS_COMPLETIONS, HELP_WEIGHT, LOW_PCT, MIXED_SET, CORE_PACK, TIER_WEIGHT, isMixed, completionsOf, rungStatus, rungStatusText, packSecured, topPassTimes,
    PAPER_SET, PAPER_NOTE, isPaper, weakRanking, pickWeak, WEAK_MIN_QUESTIONS, WEAK_MIN_BLOCKS, WEAK_SIZE, studentGuidance, slipsFor, REPORT_KINDS, REPORT_NOTE_MAX,
    packStatus, packStatusText, levelFinish, startHighNudge, lowNudge, pnlWarnings, TIER_NAMES, landingSections, mixedCandidates, pickMixed, mixedScore, mixedAverage };
});

// ===================== Browser page (exam.html only) =====================
if (typeof document !== "undefined" && document.getElementById("exam-app")) Store.whenReady(function () {
  "use strict";
  const X = self.ExamMode;
  const $ = (id) => document.getElementById(id);
  const app = $("exam-app");
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const RUN_TIMEOUT_MS = 5000; // as app.js: a run, or a marking, is stopped after this long

  // Teacher Preview (EM4, decision 32): exam.html?preview=<pack id>, opened inside teacher.html (its Exam Mode page), as
  // the practice page's teacher practice: a pack, draft or live, exactly as a student sees it, and nothing saved. The
  // records are kept in memory only, so the rungs, variants and summaries still work while the page is open; nothing
  // goes to this browser's storage or the server (app.js stopRecording, and no backend).
  const params = new URLSearchParams(location.search);
  const previewId = params.get("preview");
  const preview = !!previewId && typeof previewAllowed === "function" && previewAllowed(self);
  if (previewId && !preview) { location.replace("app.html"); return; }
  if (preview) { stopRecording(Store); document.body.classList.add("teacher-practice", "exam-preview"); }
  const student = preview ? PREVIEW_STUDENT : Store.currentStudent();
  if (!student) { location.replace("app.html"); return; }
  $("student-name").textContent = student.name;
  Store.setupDisplaySettings();
  if (preview) {
    $("exam-main").insertAdjacentHTML("afterbegin", '<p class="notice em-preview-note"><strong>Teacher preview.</strong> You see this exam set as a student would. Nothing you do here is saved.</p>');
    document.querySelectorAll(".privacy").forEach((p) => { p.textContent = "Teacher preview: nothing is saved, here or on the server."; });
  }
  // Backend mode (EM2): Exam Mode work goes to the class's server too, and the page only opens when the class has
  // Exam Mode switched on (the teacher's switch, or the stage's default). Local mode: always open, this browser only.
  const BE = !preview && self.Backend && self.Backend.enabled ? self.Backend : null;
  // Switched off: only an assignment's Exam Mode question opens (EM3: the teacher chose it); everything else says so.
  // Open homework with the Exam Mode section (EM3b) opens all of it too: the teacher set it, and its card links here.
  const examHomework = (Store.homework(student.id) || []).some((hw) => !hw.complete && (hw.units || []).includes("exam-mode") &&
    !(typeof hw.due_on === "string" && new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" }) > hw.due_on));
  const examOff = !!(BE && Store.examMode(student.id) === false && !examHomework);
  if ($("exam-board-link")) $("exam-board-link").hidden = !BE; // the Exam leaderboard needs the class's server
  if ($("exam-paper-link")) $("exam-paper-link").hidden = preview; // paper practice records, so not in a preview
  // An assignment being done (#asg/<assignment id>/<question>): its tries are saved with its id, and Next goes back to
  // the assignment's page (practice.html?assignment=, EM3b: one page lists all its items and counts them).
  let asgCtx = null;
  const assignmentHref = (aid) => "practice.html?assignment=" + encodeURIComponent(aid);
  const go = (hash) => { if (asgCtx) location.href = assignmentHref(asgCtx.id); else location.hash = hash; };
  const nextHref = (hash) => (asgCtx ? assignmentHref(asgCtx.id) : hash);

  // ---------- Saved in this browser (store.js patterns: readJson/writeJson already catch storage errors) ----------
  // In backend mode this is a copy of the student's records, merged with the server's when the page opens.
  // modelSeenSent and tutorialSent: the events already on their way to the server (so each is sent once).
  // visits (EM4): { question id: times through }, for the variant rotation and the rung 5 pool (X.doneCount).
  const KEY = X.STORAGE_PREFIX + student.id;
  const saved = Object.assign({ attempts: [], help: [], pasteFlags: [], modelSeen: {}, modelSeenSent: {}, tutorialSeen: false, tutorialSent: false, visits: {} },
    preview ? { tutorialSeen: true } : Store.readJson(KEY) || {});
  if (!saved.visits) saved.visits = {};
  const persist = () => { if (preview) return; try { Store.writeJson(KEY, saved); } catch (e) { /* storage full or blocked: carry on */ } };
  const newId = () => "x-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  // One time through a rung or question, counted on its first check (EM4): the next visit to that rung gets the variant
  // done least, and rung 5 shows the questions done least. thisVisit is emptied each time the page changes (route).
  // EM5: each visit has its own id (thisVisit[q.id]), saved on its records (rec.visit), so a rung's completions are told
  // apart from retries: a completion is a visit's first checks (X.completionsOf). Retry on a full question keeps the visit.
  let thisVisit = {};
  let keepVisit = false;
  function visit(q) {
    if (thisVisit[q.id]) return;
    thisVisit[q.id] = "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    saved.visits[q.id] = (saved.visits[q.id] || 0) + 1;
    persist();
  }
  // code: the program the attempt was marked on (sent to the server only when marks were lost, never kept here).
  function record(entry, code) {
    // Paper practice is kept apart: a self-marked answer never makes a later typed one a second attempt (or the other way).
    const prior = saved.attempts.filter((a) => a.questionId === entry.questionId && a.rung === entry.rung && (entry.step == null || a.step === entry.step) && X.isPaper(a) === X.isPaper(entry));
    const owner = packOf(entry.questionId);
    const r = Object.assign({ id: newId(), at: new Date().toISOString(), attempt: prior.length + 1, first: prior.length === 0, recorded: true, packId: owner ? owner.id : pack.id },
      typeof thisVisit[entry.questionId] === "string" ? { visit: thisVisit[entry.questionId] } : {}, asgCtx ? { assignmentId: asgCtx.id } : {}, entry);
    saved.attempts.push(r);
    persist();
    // A full question with "check yourself" points waits until they are checked (or the student leaves the question).
    if (r.points.some((p) => p.how === "unsure")) hold(r, code); else send(r, code);
    lowNudgeAfter(r);
    return r;
  }

  // ---------- Nudges and the "not done yet" warning (EM5; decisions 1 and 10) ----------
  // Shown above the page (#em-nudges), emptied on every new page. No blocks: every rung stays open.
  const nudgeBox = () => $("em-nudges");
  const pnlLink = (w) => '<a href="practice.html?unit=' + encodeURIComponent(w.unit) + '">' + esc(w.title) + " (Pythons and Ladders level " + w.level + ")</a>";
  function showNudge(html) { const b = nudgeBox(); if (b && html) b.insertAdjacentHTML("beforeend", '<p class="em-nudge">' + html + "</p>"); }
  // Doing badly: the first time through a rung (one completion) under 50% suggests the rung below and the matching
  // Pythons and Ladders level. Once per visit; not in a mixed set (it isn't a rung) or the teacher's Preview.
  let nudgedVisit = {};
  function lowNudgeAfter(r) {
    if (preview || X.isMixed(r) || !r.visit || nudgedVisit[r.visit]) return;
    const q = questionById(r.questionId), p = packOf(r.questionId);
    if (!q || !p) return;
    const c = X.completionsOf([q], saved.attempts).find((x) => x.visit === r.visit);
    if (!c) return; // not finished yet (rung 1's second part, rung 4's other steps)
    nudgedVisit[r.visit] = true;
    const n = X.lowNudge(q.rung, c.total, c.max);
    if (!n) return;
    const e = (p.pnl || [])[0];
    const pl = e ? X.pnlWarnings(p, {}, self.Curriculum)[0] : null;
    showNudge(esc(n.text) + (n.rung ? ' <a href="#pack/' + esc(p.id) + "/" + X.rungsOf(p)[n.rung - 1].key + '">Go to exam level ' + n.rung + ": " + esc(X.rungName(p, n.rung)) + "</a>." : "") +
      (pl ? " You could also practise " + pnlLink(pl) + "." : ""));
  }
  // Starting high: opening rung n above the first rung not passed.
  function startHighNudgeFor(p, n) {
    if (preview || asgCtx) return;
    const st = X.packStatus(p, saved.attempts, { visits: saved.visits });
    const nu = X.startHighNudge(st, n);
    if (!nu) return;
    const href = nu.rung < 5 ? "#pack/" + p.id + "/" + X.rungsOf(p)[nu.rung - 1].key : "#pack/" + p.id;
    showNudge(esc(nu.text) + ' <a href="' + esc(href) + '">Go to exam level ' + nu.rung + ": " + esc(X.rungName(p, nu.rung)) + "</a>");
  }
  // The pack page's "not done yet" warning: the main site's own progress (this browser's copy, which backend mode keeps
  // up to date) for each Pythons and Ladders level the pack needs.
  const pnlWarningsHtml = (p) => (preview ? "" : X.pnlWarnings(p, Store.loadProgress(student.id).units, self.Curriculum).map((w) =>
    '<p class="em-warning">You haven\'t done ' + pnlLink(w) + " yet. You can still try this exam set.</p>").join(""));

  // ---------- The server (backend mode, EM2) ----------
  // Each recorded attempt goes into backend.js's outbox (sent after each try, and again until it arrives), as a row of
  // exam_attempts (X.toServerRow). queued marks it as on its way, so it is never sent twice from this browser.
  const packOf = (qid) => (data ? X.packOfQuestion(data.packs, qid) : null);
  const stepsTotalOf = (qid) => (data ? X.stepsTotalOf(data.packs, qid) : null);
  let held = null; // { rec, code }: a full question's attempt waiting for its self-checks
  function send(rec, code) {
    if (!BE || rec.queued) return;
    const p = packOf(rec.questionId);
    if (!p) return; // a question that's no longer in exam-mode.json
    rec.queued = BE.queueExam(student.id, X.toServerRow(rec, p.id, code));
    persist();
  }
  function hold(rec, code) { releaseHeld(); held = { rec, code }; }
  function releaseHeld() { if (held) { const h = held; held = null; send(h.rec, h.code); } }
  addEventListener("pagehide", releaseHeld); // into the outbox (kept in this browser), sent now or next time
  const event = (type, extra) => Object.assign({ record_id: newId(), record_type: type, timestamp: new Date().toISOString() }, extra || {});
  // at: when it was opened, if not now (paper practice: the same moment as its attempt, which the server then accepts).
  function sendModelSeen(qid, at) {
    if (!BE || saved.modelSeenSent[qid]) return;
    if (BE.queueExamEvent(student.id, event("exam_model_seen", Object.assign({ task_id: qid }, at ? { timestamp: at } : {})))) { saved.modelSeenSent[qid] = true; persist(); }
  }
  function sendTutorialSeen() {
    if (!BE || saved.tutorialSent) return;
    if (BE.queueExamEvent(student.id, event("exam_tutorial_seen"))) { saved.tutorialSent = true; persist(); }
  }
  // When the page opens: the server's records join this browser's (the same scores on any computer), and anything this
  // browser has that the server hasn't (EM1's records, kept here only, the first time) is sent. Offline, or a server
  // without Exam Mode: the page carries on with this browser's records.
  async function syncWithServer() {
    if (!BE) return;
    const r = await BE.examProgress();
    if (r.status !== 200 || !r.body || !Array.isArray(r.body.attempts)) return;
    const server = r.body.attempts.map((row) => X.fromServerRow(row, stepsTotalOf(row.question_id)));
    const onServer = new Set(server.map((a) => a.id));
    for (const a of saved.attempts) if (onServer.has(a.id)) a.queued = true; else send(a, null);
    saved.attempts = X.mergeRecords(saved.attempts, server);
    for (const m of r.body.model_seen || []) { saved.modelSeen[m.question_id] = true; saved.modelSeenSent[m.question_id] = true; }
    for (const qid of Object.keys(saved.modelSeen)) sendModelSeen(qid);
    if (r.body.tutorial_seen) { saved.tutorialSeen = true; saved.tutorialSent = true; } else if (saved.tutorialSeen) sendTutorialSeen();
    persist();
  }

  // ---------- Python (worker.js, with the page's 5-second stop) ----------
  const pyStatus = $("py-status");
  const runner = {
    worker: null, ready: null, job: null, seq: 0, timer: null,
    start() {
      pyStatus.textContent = "loading…";
      let resolveReady;
      this.ready = new Promise((res) => { resolveReady = res; });
      try { this.worker = new Worker("worker.js"); } catch (e) { pyStatus.textContent = "couldn't start (open the site through a web server – see README)"; resolveReady(false); return; }
      this.worker.onmessage = (e) => {
        const m = e.data;
        if (m.type === "ready") { pyStatus.textContent = "ready"; resolveReady(true); }
        else if (m.type === "load-error") { pyStatus.textContent = "couldn't load – check your internet connection, then reload"; resolveReady(false); }
        else if (this.job && m.id === this.job.id) {
          if (m.type === "progress") { this.job.results[m.index] = m.result; this.arm(); }
          else if (m.type === "done" || m.type === "marked") { clearTimeout(this.timer); const j = this.job; this.job = null; j.resolve(m.type === "marked" ? m.result : j.results); }
        }
      };
      this.worker.onerror = () => { pyStatus.textContent = "couldn't load"; resolveReady(false); };
    },
    arm() { clearTimeout(this.timer); this.timer = setTimeout(() => this.timeout(), RUN_TIMEOUT_MS); },
    timeout() {
      const j = this.job;
      if (!j) return;
      this.job = null;
      this.worker.terminate();
      this.start();
      if (j.mark) j.resolve({ timeout: true });
      else {
        const first = j.results.findIndex((r) => r == null);
        j.resolve(j.results.map((r, i) => r || (i === first ? { output: "", error: { type: "Timeout" }, inputsLeft: 0 } : { output: "", error: null, notRun: true })));
      }
    },
    async send(msg, n) {
      if (!(await this.ready)) return null;
      while (this.job) await this.job.done;
      let markDone;
      const done = new Promise((res) => { markDone = res; });
      return new Promise((resolve) => {
        const id = ++this.seq;
        this.job = { id, mark: msg.type === "mark", done, results: new Array(n || 0).fill(null), resolve: (r) => { markDone(); resolve(r); } };
        this.arm();
        this.worker.postMessage(Object.assign({ id }, msg));
      });
    },
    run(code, inputLists) { return this.send({ type: "run", code, tests: inputLists, maxLines: 2000 }, inputLists.length); },
    mark(code, question, check) { return this.send({ type: "mark", code, question: JSON.stringify(question), check: check ? JSON.stringify(check) : null }); },
  };
  runner.start();
  // Batch 6: run code once for each test as the marker does (X.testProgram: the test's random numbers and given code
  // first), with an error's line counted from the code itself. spare: add each test's spare inputs. null if Python
  // couldn't load.
  async function runTests(q, tests, code, spare) {
    const out = [];
    for (const t of tests) {
      const p = X.testProgram(q, t, code);
      const r = await runner.run(p.code, [t.inputs.concat(spare ? t.spare || [] : [])]);
      if (!r) return null;
      const res = r[0];
      if (res && res.error && typeof res.error.line === "number") res.error = Object.assign({}, res.error, { line: res.error.line > p.offset ? res.error.line - p.offset : null });
      out.push(res);
    }
    return out;
  }

  // ---------- Small pieces ----------
  function highlight(code) {
    const re = /(#[^\n]*|\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(if|elif|elseif|else|endif|then|while|endwhile|for|next|to|in|def|function|endfunction|return|and|or|not|AND|OR|NOT|True|False|true|false|None|break|continue|pass)\b|\b(print|input|int|float|str|len|range)\b(?=\()|\b(\d+(?:\.\d+)?)\b/g;
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      const cls = m[1] ? "c" : m[2] ? "s" : m[3] ? "k" : m[4] ? "f" : "n";
      out += esc(code.slice(last, m.index)) + '<span class="tok-' + cls + '">' + esc(m[0]) + "</span>";
      last = re.lastIndex;
    }
    return out + esc(code.slice(last));
  }
  const blockById = {};
  // How a block is named to students (decision 23, EM1c): its display title, what the code does; never the old
  // cue-phrase name. In rung 1's feedback the title is followed by the bullet of the current question it answers
  // (decision 24), e.g. Keep asking until a stop value – “repeats until 0 is entered”, so the feedback never quotes
  // another setting. A pack's display title (where it has one) replaces its planning title the same way.
  const quoted = (s) => "“" + s + "”";
  const blockTitle = (id) => blockById[id].display.title;
  const blockWithBullet = (id, bullet) => blockTitle(id) + " – " + quoted(String(bullet).replace(/\.\s*$/, ""));
  const packTitle = (p) => (p.display && p.display.title) || p.title;
  // One block, plain job first (decision 23): the title, "In the question you'll see:", "What to write:" (Python, with
  // the ERL under it behind Show ERL), "Exam term:", "Common mistake:". tag: "li" on the Blocks page, "div" elsewhere.
  function blockCardHtml(b, tag, extra) {
    const d = b.display;
    return "<" + tag + ' class="em-block" id="block-' + esc(b.id) + '"><h3 class="em-block-title">' + esc(d.title) + "</h3>" +
      '<p class="em-block-label">In the question you\'ll see:</p><ul class="em-examples">' + d.questionExamples.map((x) => "<li>" + esc(quoted(x)) + "</li>").join("") + "</ul>" +
      // tabindex 0: a code box that scrolls sideways on a phone can be scrolled with the keyboard (as app.js markScrollers).
      '<p class="em-block-label">What to write:</p><pre class="code" tabindex="0">' + highlight(d.python) + "</pre>" +
      '<p><button type="button" class="secondary em-erl-btn" aria-expanded="false" aria-controls="erl-' + esc(b.id) + '">Show ERL</button></p>' +
      '<div id="erl-' + esc(b.id) + '" class="em-erl" hidden><p class="em-block-label">In OCR Exam Reference Language:</p><pre class="code" tabindex="0">' + highlight(d.erl) + "</pre></div>" +
      '<p><span class="em-block-label">Exam term:</span> ' + esc(d.examTerm) + "</p>" +
      '<p><span class="em-block-label">Common mistake:</span> ' + esc(d.commonMistake) + "</p>" + (extra || "") + "</" + tag + ">";
  }
  // Show ERL / Hide ERL on any block card.
  document.addEventListener("click", (e) => {
    const btn = e.target.closest && e.target.closest(".em-erl-btn");
    if (!btn) return;
    const box = document.getElementById(btn.getAttribute("aria-controls"));
    const open = box.hidden;
    box.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "Hide ERL" : "Show ERL";
  });
  const markIcon = (ok) => (ok === true ? '<span class="em-mark em-yes" aria-hidden="true">✓</span>' : ok === false ? '<span class="em-mark em-no" aria-hidden="true">✗</span>' : '<span class="em-mark em-unsure" aria-hidden="true">?</span>');
  const markWord = (ok) => (ok === true ? "got" : ok === false ? "missed" : "check yourself");

  // The question as an exam paper sets it: stem, opening line, bullets, the rider, the marks, the answer-format line.
  // noFormat: rung 1 (Decode) asks which format is allowed, so its answer isn't shown above the question.
  function paperHtml(q, noFormat) {
    return '<div class="exam-paper">' +
      '<p class="exam-stem">' + esc(q.stem) + "</p>" +
      // Batch 3 (B9): a function the question supplies is shown, in ERL (Python with "Show in Python"), as on the paper.
      (q.showGiven && q.given ? '<p class="small">Already written:</p><pre class="code exam-given" tabindex="0">' + highlight(showPython ? q.given.trim() : X.toErl(q.given)) + "</pre>" : "") +
      "<p>" + esc(q.opening) + "</p>" +
      '<ul class="exam-bullets">' + q.bullets.map((b) => "<li>" + esc(b) + "</li>").join("") + "</ul>" +
      (q.rider ? '<p class="exam-rider">' + esc(q.rider) + "</p>" : "") +
      '<p class="exam-marks">[' + q.marks + "]</p>" +
      "</div>" +
      (noFormat ? "" : '<p class="exam-format small">' + esc(q.answerFormat) + "</p>");
  }

  // "Say it simply" (rungs 1-3): the plain-English version of the question. Each use is recorded (decision 14).
  let helpUsed = false;
  function sayItSimplyHtml(q) {
    return '<div class="say-simply"><button type="button" class="secondary" id="say-btn" aria-expanded="false" aria-controls="say-text">Say it simply</button>' +
      '<p id="say-text" class="say-text" hidden>' + esc(q.sayItSimply) + "</p></div>";
  }
  function wireSayItSimply(q, rung) {
    const b = $("say-btn");
    if (!b) return;
    b.addEventListener("click", () => {
      const t = $("say-text");
      const open = t.hidden;
      t.hidden = !open;
      b.setAttribute("aria-expanded", String(open));
      if (open) { helpUsed = true; saved.help.push({ at: new Date().toISOString(), questionId: q.id, rung }); persist(); }
    });
  }

  // "Show in Python" (rungs 1-3): code is shown in ERL by default (decision 3); the button switches to Python and back.
  let showPython = false;
  const viewCode = (code, kind) => (showPython ? code : X.toErl(code, kind));
  const viewLine = (line) => (showPython ? line : X.toErlLine(line));
  // Decision 37: in the ERL view, code with a for-each loop is shown in Python, with one line saying why.
  const erlNote = (code, python) => (!(python == null ? showPython : python) && X.pythonOnlyNote(code) ? '<p class="small em-erl-note">' + esc(X.pythonOnlyNote(code)) + "</p>" : "");
  function langToggleHtml() {
    return '<p class="lang-toggle"><button type="button" class="secondary" id="lang-btn" aria-pressed="' + showPython + '">' + (showPython ? "Show in ERL" : "Show in Python") + "</button> " +
      '<span class="small">The code is shown in ' + (showPython ? "Python" : "OCR Exam Reference Language (ERL), as in the exam") + ".</span></p>";
  }
  function wireLangToggle(redraw) {
    const b = $("lang-btn");
    if (b) b.addEventListener("click", () => { showPython = !showPython; redraw(); const nb = $("lang-btn"); if (nb) nb.focus(); });
  }

  // ---------- The code editor (as app.js: CodeMirror, Tab indents, Esc then Tab leaves; the text box if the CDN fails) ----------
  let editor = null;
  const PASTE_TASK = { type: "write", starter: "", tests: [] }; // paste-flag.js judges an editor paste against this
  function editorHtml(code, label) {
    return '<label for="editor" class="editor-label">' + esc(label || "Your answer (Python)") + "</label>" +
      '<textarea id="editor" class="editor" spellcheck="false" autocomplete="off" autocapitalize="off" rows="12" aria-describedby="editor-help">' + esc(code || "") + "</textarea>" +
      '<p id="editor-help" class="small">Tab indents by 4 spaces. Press Esc then Tab to leave the editor.</p>';
  }
  function wireEditor(onChange, onPaste) {
    const ta = $("editor");
    editor = null;
    if (typeof CodeMirror === "function" && typeof editorEnter === "function") {
      let escPressed = false;
      const leave = (cm, dir) => {
        const input = cm.getInputField();
        const all = [...document.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])')]
          .filter((el) => el === input || (!el.closest(".CodeMirror") && el.offsetParent !== null));
        for (let i = all.indexOf(input) + dir; i >= 0 && i < all.length; i += dir) { all[i].focus(); if (document.activeElement === all[i]) return; }
      };
      const indentOrLeave = (dir) => (cm) => { if (escPressed) { escPressed = false; leave(cm, dir); return undefined; } editorTab(cm, dir); return undefined; };
      const cm = CodeMirror.fromTextArea(ta, {
        mode: { name: "python", version: 3 }, lineNumbers: true, indentUnit: 4, tabSize: 4, indentWithTabs: false,
        smartIndent: false, electricChars: false, matchBrackets: true, viewportMargin: Infinity,
        extraKeys: { Enter: editorEnter, Tab: indentOrLeave(1), "Shift-Tab": indentOrLeave(-1), Esc: () => { escPressed = true; } },
      });
      cm.on("keydown", (_, e) => { if (!["Escape", "Tab", "Shift"].includes(e.key)) escPressed = false; });
      cm.on("change", () => onChange(cm.getValue()));
      cm.on("beforeChange", (_, change) => {
        if (change.origin !== "paste") return;
        const end = CodeMirror.Pos(cm.lastLine(), cm.getLine(cm.lastLine()).length);
        onPaste(change.text.join("\n"), cm.getRange(CodeMirror.Pos(0, 0), change.from) + cm.getRange(change.to, end));
      });
      const input = cm.getInputField();
      input.setAttribute("aria-label", "Your answer (Python)");
      input.setAttribute("aria-describedby", "editor-help");
      document.querySelector('label[for="editor"]').addEventListener("click", () => cm.focus());
      editor = { get: () => cm.getValue(), set: (v) => cm.setValue(v) };
      return;
    }
    ta.addEventListener("input", () => onChange(ta.value));
    ta.addEventListener("paste", (e) => onPaste(e.clipboardData ? e.clipboardData.getData("text") : "", ta.value.slice(0, ta.selectionStart) + ta.value.slice(ta.selectionEnd)));
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); ta.setRangeText("    ", ta.selectionStart, ta.selectionEnd, "end"); onChange(ta.value); }
    });
    editor = { get: () => ta.value, set: (v) => { ta.value = v; } };
  }

  // Paste flag (paste-flag.js, as on the rest of the site): a whole-program or long paste is recorded and the student is
  // told. Exam Mode keeps its own flags (homework rules come in EM3), so the main site's paste log isn't changed.
  let pasteFlagged = false;
  function pasteHandler(questionId, rung) {
    return (text, rest) => {
      if (!self.PasteFlag) return;
      const why = PasteFlag.reason(text, PASTE_TASK, rest);
      if (!why) return;
      pasteFlagged = true;
      saved.pasteFlags.push({ at: new Date().toISOString(), questionId, rung, lines: PasteFlag.lineCount(text), reason: why });
      persist();
      const help = $("editor-help");
      const old = document.querySelector(".paste-flag");
      if (old) old.remove();
      if (help) help.insertAdjacentHTML("afterend", '<div class="notice notice-down paste-flag" role="alert"><p>' + esc(PasteFlag.MESSAGE) + "</p></div>");
    };
  }

  // ---------- Views ----------
  // pack: the pack on the page (set by route from the address; EM4: there can be several).
  let data = null, pack = null;
  const questionById = (id) => (data ? X.questionOf(data.packs, id) : null);
  // The packs this viewer can open (decision 32): a student, the live ones; the teacher's Preview, the pack previewed.
  const visiblePacks = () => (preview ? data.packs.filter((p) => p.id === previewId) : X.livePacks(data.packs));
  const visiblePack = (id) => visiblePacks().find((p) => p.id === id) || null;
  const fullQuestions = () => X.fullQuestionsOf(pack);
  const rungLabel = (n) => "Exam level " + n + " of 5: " + X.rungName(pack, n);
  // Where a rung's Next goes: the next rung (its variant is chosen when it opens), and after rung 4 the full question
  // done least.
  const nextAfter = (n) => (n < 4 ? "#pack/" + pack.id + "/" + X.rungsOf(pack)[n].key : "#q/" + (X.poolShown(pack, saved.attempts, saved.visits)[0] || fullQuestions()[0]).id);
  const nextName = (n) => (n < 4 ? X.rungName(pack, n + 1) : pack.kind === "block" ? "Write" : "the full questions");
  let viewStarted = Date.now();

  function setView(html, title) {
    app.innerHTML = html + (BE && reportCtx ? reportHtml() : "");
    document.title = (title ? title + " – " : "") + "Exam Mode – Pythons and Ladders";
    // The navigation shows where the student is: Blocks, My exam scores, or Packs (the landing page, a pack's rungs and
    // its full questions). The tutorial is none of them.
    const section = /^#blocks/.test(location.hash) ? "blocks" : /^#scores/.test(location.hash) ? "scores" : /^#leaderboard/.test(location.hash) ? "leaderboard"
      : /^#(mixed|weak)/.test(location.hash) ? "mixed" : /^#paper/.test(location.hash) ? "paper"
      : /^#(tutorial|asg\/)/.test(location.hash) ? "" : "pack";
    document.querySelectorAll(".exam-nav a").forEach((a) => {
      if (a.dataset.section === section) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  function focusHeading() { const h = app.querySelector("h2"); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); } }

  // A finish-panel link to the page already open (Try this rung again, with one variant) does nothing as a link: redraw instead.
  app.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest(".em-finish a");
    if (a && a.getAttribute("href") === location.hash) { e.preventDefault(); route(); }
  });
  function route() {
    releaseHeld(); // leaving a full question: its attempt goes as it is (any unchecked point as not checked)
    viewStarted = Date.now();
    helpUsed = false;
    pasteFlagged = false;
    showPython = false; // each page starts in ERL, as the exam does
    if (!keepVisit) thisVisit = {}; // EM5: Retry on a full question is the same visit (the same time through)
    keepVisit = false;
    mixedCtx = null;
    reportCtx = null;
    document.body.classList.remove("em-paper-print");
    if (nudgeBox()) nudgeBox().innerHTML = "";
    decodeState = parsons = fillAnswers = stepsState = readState = fixState = null; // each visit to a rung starts afresh (EM4)
    stepsCode = "";
    const h = location.hash || (preview ? "#pack/" + previewId : "#home");
    let m;
    asgCtx = null;
    document.querySelector(".exam-nav").hidden = examOff;
    pack = visiblePacks()[0] || null;
    if ((m = /^#asg\/([0-9a-f-]{36})(?:\/([\w-]+))?$/i.exec(h))) { showAssignment(m[1], m[2]); focusHeading(); return; }
    if (examOff) { // EM2: the class has Exam Mode switched off
      document.title = "Exam Mode – Pythons and Ladders";
      app.innerHTML = "<h2>Exam Mode</h2><p>Exam Mode isn't switched on for your class. Ask your teacher.</p><p><a href=\"app.html\">← Back to your units</a></p>";
      focusHeading();
      return;
    }
    // EM4: #pack/<id>/<rung key>, with /A, /B or /C for one variant (else the variant done least, X.pickVariant).
    const q5 = (m = /^#q\/([\w-]+)$/.exec(h)) ? questionById(m[1]) : null;
    if (h === "#tutorial" || (h === "#home" && !saved.tutorialSeen)) showTutorial(0); // first visit: the tutorial first
    else if (h === "#leaderboard") showLeaderboard();
    else if (h === "#blocks") showBlocks();
    else if (h === "#scores") showScores();
    else if (!preview && h === "#mixed") showMixedSetup();
    else if (!preview && (m = /^#mixed\/(\d+|end)$/.exec(h))) showMixed(m[1]);
    else if (!preview && h === "#weak") showWeak();
    else if (!preview && h === "#paper") showPaperSetup();
    else if (!preview && (m = /^#paper\/(\d+)$/.exec(h))) showPaper(+m[1]);
    else if ((m = /^#pack\/([\w-]+)\/([a-z]+)(?:\/([A-Z]))?$/.exec(h)) && visiblePack(m[1])) showRungKey(visiblePack(m[1]), m[2], m[3]);
    else if (q5 && q5.rung === 5 && visiblePack(packOf(q5.id).id)) { pack = packOf(q5.id); showQuestion(q5); startHighNudgeFor(pack, 5); }
    else if ((m = /^#pack\/([\w-]+)$/.exec(h)) && visiblePack(m[1])) { pack = visiblePack(m[1]); showPack(); }
    else showHome();
    focusHeading();
  }
  // A rung by its key: the variant asked for, or the one done least.
  function showRungKey(p, key, variant) {
    pack = p;
    const r = X.rungsOf(p).find((x) => x.key === key);
    if (!r || r.n === 5) { showPack(); return; }
    const q = variant ? X.questionsAt(p, r.n).find((x) => x.variant === variant) : X.pickVariant(p, r.n, saved.attempts, saved.visits);
    if (!q) { showPack(); return; }
    showRung(q);
    startHighNudgeFor(p, r.n);
  }
  // A rung 1-4 question, drawn by its rung's page (EM4: a block pack's rungs use the same pages where they can).
  function showRung(q) {
    pack = packOf(q.id);
    // The report link's step: exam level 1's part, or exam level 4's step, as it is when the form is sent.
    reportCtx = { q, rung: q.rung, step: () => (decodeState && q.rung === 1 ? (decodeState.part2Open ? 2 : 1) : stepsState && !stepsState.finished ? q.activity.steps[stepsState.idx].n : null) };
    ({ decode: showDecode, skeleton: showSkeleton, fill: showFill, steps: showSteps, read: showRead, fix: showFix })[X.rungsOf(pack)[q.rung - 1].ui](q);
  }

  // The tutorial (decision 21): four short screens. Finishing or skipping it is remembered, and the landing page has a
  // link to see it again.
  function showTutorial(i) {
    const t = X.TUTORIAL[i];
    const last = i === X.TUTORIAL.length - 1;
    setView('<p class="small em-count">Step ' + (i + 1) + " of " + X.TUTORIAL.length + '</p><h2>' + esc(t.title) + "</h2>" + '<div class="em-tutorial">' + t.html + "</div>" +
      '<p class="em-after"><button type="button" class="secondary" id="tut-back"' + (i === 0 ? " disabled" : "") + '>Back</button> ' +
      '<button type="button" class="primary" id="tut-next">' + (last ? "Start Exam Mode" : "Next") + "</button> " +
      (last ? "" : '<button type="button" class="secondary" id="tut-skip">Skip</button>') + "</p>", "How Exam Mode works");
    // A block shown as an example (screen 1: B8), in the same layout as the Blocks page.
    app.querySelectorAll("[data-block-example]").forEach((el) => { const b = blockById[el.dataset.blockExample]; if (b) el.innerHTML = blockCardHtml(b, "div"); });
    const done = () => {
      saved.tutorialSeen = true;
      persist();
      sendTutorialSeen(); // backend mode: seen on any computer
      if (location.hash === "#home") route(); else location.hash = "#home";
    };
    $("tut-back").addEventListener("click", () => { showTutorial(i - 1); focusHeading(); });
    $("tut-next").addEventListener("click", () => { if (last) done(); else { showTutorial(i + 1); focusHeading(); } });
    if ($("tut-skip")) $("tut-skip").addEventListener("click", done);
  }

  // The landing page (decision 21, mirroring the main site): one card per pack, with the rung reached, the first-attempt
  // and best score on its full questions, and Continue.
  // EM5: two sections (Blocks in teaching order, then Putting blocks together), "Next up" (the first pack not passed),
  // each card's rung passed and progress on the next rung, its secured score, and Revisit when that is under 100%.
  function showHome() {
    const packs = visiblePacks();
    const sec = X.landingSections(data, packs, saved.attempts);
    const score = (s) => s.total + "/" + s.max;
    const statusLine = (st, cur, p) => {
      const rung = cur && cur.completions ? "Exam level " + st.firstOpen + " (" + X.rungName(p, st.firstOpen) + "): " + X.rungStatusText(cur) : "";
      const lead = st.completed ? "" : X.packStatusText(st);
      const text = (lead ? "<strong>" + esc(lead) + "</strong>" + (rung ? " · " : "") : "") + esc(rung);
      return text ? '<p class="em-pack-status">' + text + "</p>" : "";
    };
    const card = (p) => {
      const st = X.packStatus(p, saved.attempts, { visits: saved.visits });
      const g = X.packProgress(p, saved.attempts);
      const cur = st.firstOpen ? st.rungs[st.firstOpen - 1] : null;
      const next = p.id === sec.nextUp;
      return '<li class="em-pack-card' + (next ? " em-next" : "") + (st.passed ? " em-passed" : "") + (st.completed ? " em-completed" : "") + '">' + (next ? '<p class="em-next-label">Next up</p>' : "") +
        "<h4>Exam set " + esc(p.id) + ": " + esc(packTitle(p)) + (st.completed ? ' <span class="em-badge-completed">Completed</span>' : "") + "</h4>" +
        (st.completed && st.completedAt ? '<p class="em-completed-on small">Completed ' + esc(shortDay(st.completedAt)) + "</p>" : "") +
        '<p class="small">Building blocks: ' + p.blocks.map((b) => esc(blockTitle(b))).join(", ") + ".</p>" +
        // A completed card has the Completed badge, so its status line doesn't also say "Passed" (any rung still to pass is still listed).
        statusLine(st, cur, p) +
        (st.secured.secured ? '<p class="em-secured">Secured score: ' + st.secured.score + "% · " + esc(st.secured.band) + (st.revisit ? ' <span class="flag">Revisit</span>' : "") + "</p>" : "") +
        "<p>" + (g.first ? "Full questions: first attempt " + score(g.first) + ", best " + score(g.best) + " (" + g.fullTried + " of " + g.fullCount + " tried)" : "Full questions: not tried yet") + "</p>" +
        // A completed pack's button is "Try again", which opens the rung picker (the pack page); before that, Continue goes on from where the student is.
        '<p class="em-pack-actions"><a class="em-continue" href="' + esc(st.completed ? "#pack/" + p.id : st.next) + '">' +
        (st.completed ? "Try again" : st.revisit ? "Revisit" : st.started ? "Continue" : "Start") + '</a> <a href="#pack/' + esc(p.id) + '">All exam levels</a></p></li>';
    };
    // Collapsible sections by tier (then "Putting blocks together"). Open: the one the student is working in (the one with
    // "Next up"), unless they have opened or closed it themselves, which is remembered per student in this browser.
    const memory = readOpenSections();
    const section = (g) => {
      const open = g.id in memory ? !!memory[g.id] : g.packs.some((p) => p.id === sec.nextUp);
      return '<details class="em-section" data-section="' + esc(g.id) + '"' + (open ? " open" : "") + '><summary><span class="em-section-name">' + esc(g.title) + '</span> <span class="em-section-count">' +
        g.complete + " of " + g.packs.length + " complete</span></summary>" +
        '<ul class="em-packs">' + g.packs.map(card).join("") + "</ul></details>";
    };
    setView('<h2>Exam Mode</h2><p>Practise OCR J277 Paper 2 programming questions, marked point by point like the real exam.</p>' +
      '<p class="small"><a href="#tutorial">How Exam Mode works</a> · <a href="#mixed">Mixed sets</a>: questions from the building blocks you choose, as in the exam.' +
      (preview ? "" : ' · <a href="#paper">Paper practice</a>: write full answers on paper, then mark them yourself.') + "</p>" +
      (preview ? "" : '<p><a class="em-weak-btn" href="#weak">Practise my weak spots</a></p>') +
      '<p class="small">Exam levels 1 to 4: score 100% on an attempt to pass, or move on after 3 attempts. Exam level 5: score 80% or more first time across 3 attempts. An exam set is completed when you pass exam level 5.</p>' +
      (sec.groups.length ? sec.groups.map(section).join("") : '<p class="small">No exam sets yet.</p>'), "");
    app.querySelectorAll("details.em-section").forEach((d) => { d.dataset.shown = d.open ? "1" : "0"; d.addEventListener("toggle", () => {
      if ((d.open ? "1" : "0") === d.dataset.shown) return; // the page's own opening of the section, not the student's choice
      d.dataset.shown = d.open ? "1" : "0";
      const m = readOpenSections();
      m[d.dataset.section] = d.open;
      writeOpenSections(m);
    }); });
  }
  // Which sections the student has opened or closed (this browser only; storage can fail, so every use is guarded).
  const SECTIONS_KEY = "pyPractice.exam.sections." + student.id;
  function readOpenSections() { try { const v = JSON.parse(localStorage.getItem(SECTIONS_KEY) || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } }
  function writeOpenSections(m) { try { localStorage.setItem(SECTIONS_KEY, JSON.stringify(m)); } catch (e) { /* storage full or blocked: carry on */ } }
  // "7 Dec": a day and a short month, UK time, as on the Students page.
  const shortDay = (ms) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" });

  // Blocks: the 17, in teaching order, each plain job first (decision 23), with the packs that practise it.
  function showBlocks() {
    setView("<h2>Building blocks</h2><p>Exam questions are built from these building blocks. Each one says what the code does, then the kind of wording in a question that tells you it's needed.</p>" +
      '<ol class="em-blocks">' + data.teachingOrder.map((id) => {
        const inPacks = visiblePacks().filter((p) => p.blocks.includes(id));
        return blockCardHtml(blockById[id], "li", '<p class="small em-block-status">' + (inPacks.length ? "Practise it in " +
          inPacks.map((p) => '<a href="#pack/' + esc(p.id) + '">exam set ' + esc(p.id) + "</a>").join(" and ") : "Coming later") + "</p>");
      }).join("") + "</ol>", "Building blocks");
  }

  // A pack: the five rungs (a combination pack's or a block pack's, X.rungsOf), each set in its own context (decision
  // 21). EM4: rungs 1-4 open the variant done least; rung 5 lists the pool's questions done least, then the others.
  // In the teacher's Preview, every variant has its own link too, so each can be tried.
  function showPack() {
    const best = (qid, rung) => { const r = X.scoreSummary(saved.attempts).find((x) => x.questionId === qid && x.rung === rung);
      return !r ? "not tried" : r.best ? r.best.total + "/" + r.best.max : "Paste flagged"; };
    const R = X.rungsOf(pack);
    const shown = X.poolShown(pack, saved.attempts, saved.visits);
    const others = fullQuestions().filter((q) => !shown.includes(q));
    const fullItem = (q) => '<li><a href="#q/' + esc(q.id) + '">' + esc(q.title) + "</a> [" + q.marks + '] <span class="small">Best: ' + best(q.id, 5) + "</span></li>";
    const st = X.packStatus(pack, saved.attempts, { visits: saved.visits });
    // The picker's status for each exam level: Passed, Moved on, In progress (with the attempts so far) or Not started.
    const rungLine = (n) => { const s = st.rungs[n - 1]; return ' <span class="em-rung-status' + (s.passed ? " em-rung-passed" : "") + '">' +
      esc(s.passed ? "Passed" : s.movedOn ? "Moved on" : s.completions ? "In progress: " + X.rungStatusText(s) : "Not started") + "</span>"; };
    setView("<h2>Exam set " + esc(pack.id) + ": " + esc(packTitle(pack)) + (st.completed ? ' <span class="em-badge-completed">Completed</span>' : "") + "</h2>" +
      (st.completed ? '<p class="small">' + (st.completedAt ? "Completed " + esc(shortDay(st.completedAt)) + ". " : "") + "Pick any exam level to practise it again.</p>" : "") + (preview && !X.isLive(pack) ? '<p class="small"><span class="flag">Draft</span> Students can\'t see this exam set yet.</p>' : "") +
      pnlWarningsHtml(pack) +
      '<p class="small">Building blocks: ' + pack.blocks.map((b) => esc(blockTitle(b))).join(", ") + ".</p>" +
      '<p class="em-pack-status"><strong>' + esc(X.packStatusText(st)) + "</strong>" +
      (st.secured.secured ? " · Secured score: " + st.secured.score + "% · " + esc(st.secured.band) + (st.revisit ? ' <span class="flag">Revisit</span>' : "") : "") + "</p>" +
      '<ol class="em-rungs">' +
      R.slice(0, 4).map((r) => {
        const q = X.pickVariant(pack, r.n, saved.attempts, saved.visits);
        const list = X.questionsAt(pack, r.n);
        return '<li><a href="#pack/' + esc(pack.id) + "/" + r.key + '"><strong>Exam level ' + r.n + ": " + esc(r.name) + "</strong></a> – " + esc(q.title) + ". " + esc(r.what) + rungLine(r.n) +
          ' <span class="small">Best: ' + best(q.id, r.n) + "</span>" +
          (preview && list.length > 1 ? '<br><span class="small">Every version: ' + list.map((v) => '<a href="#pack/' + esc(pack.id) + "/" + r.key + "/" + esc(v.variant) + '">' + esc(v.variant) + " – " + esc(v.title) + "</a>").join(" · ") + "</span>" : "") + "</li>";
      }).join("") +
      "<li><strong>Exam level 5: " + (pack.kind === "block" ? "Write" : "Full questions") + "</strong> – " + esc(R[4].what) + rungLine(5) + "<ul>" + shown.map(fullItem).join("") + "</ul>" +
      (others.length ? '<p class="small">More questions in this exam set:</p><ul class="small">' + others.map(fullItem).join("") + "</ul>" : "") +
      "</li></ol>", "Exam set " + pack.id);
  }

  // ---------- Rungs 1-4: get it wrong and move on (EM3, decision 27) ----------
  // Every step has one row of buttons: Check (Check again after the first), and after the first check Try again, Show
  // answer and Next. Next is off until the first check. Next on a wrong step puts the correct version in first, so the
  // next step starts from working code; the student's own version is what was recorded at the check. Show answer is
  // recorded with exam_model_seen (X.shownId: the question, rung and step), after which that step's tries aren't recorded.
  function actionsHtml(st, opts) {
    const p = opts.prefix;
    return '<p class="em-step-actions">' +
      (opts.hideCheck ? "" : '<button type="button" class="primary" id="' + p + 'check">' +
        esc(st.tries ? opts.checkAgain || "Check again" : opts.check || "Check my answer") + "</button> ") +
      (st.tries ? '<button type="button" class="secondary" id="' + p + 'again">Practise this step</button> ' : "") +
      (st.tries && !st.shown ? '<button type="button" class="secondary" id="' + p + 'show">Show answer</button> ' : "") +
      // opts.next is null on a page whose Next would jump to another exam level: that only happens from the finish panel,
      // after a pass or the third attempt (X.rungStatus's level rule). A Next that goes on to the next part stays.
      (opts.next == null ? "" : '<button type="button" class="' + (st.tries ? "primary" : "secondary") + '" id="' + p + 'next"' + (X.nextEnabled(st) ? "" : ' disabled aria-describedby="' + p + 'next-why"') + ">" + esc(opts.next) + "</button>" +
        (X.nextEnabled(st) ? "" : ' <span class="small" id="' + p + 'next-why">Check your answer once first.</span>')) + "</p>" +
      (opts.finish ? opts.finish.html : "");
  }
  // The finish panel after an attempt on exam levels 1-4 (X.rungStatus's level rule: 100% passes, or move on after 3
  // attempts). Four states: passed on this attempt; moved on at this attempt; attempts left; already passed or moved on
  // (this attempt is practice). Next exam level shows only in the first, second and fourth, so a student can't move on early.
  // -> { html, passed, finished }; the html is "" until the program is finished (done).
  function finishPanel(q, done) {
    if (!done) return { html: "", passed: false, finished: false };
    const p = packOf(q.id) || pack, n = q.rung, R = X.rungsOf(p);
    const rs = X.rungStatus(p, n, saved.attempts);
    const c = X.completionsOf([q], saved.attempts).find((x) => x.visit === thisVisit[q.id]);
    const variants = X.questionsAt(p, n);
    const other = variants.filter((v) => v.id !== q.id).sort((a, b) => (saved.visits[a.id] || 0) - (saved.visits[b.id] || 0))[0];
    const base = "#pack/" + p.id + "/" + R[n - 1].key;
    const link = (cls, href, text) => '<a class="' + cls + '" href="' + esc(href) + '">' + esc(text) + "</a> ";
    const again = (text) => link("em-secondary-link", other ? base + "/" + other.variant : base + "/" + q.variant, text);
    const fin = X.levelFinish(n, rs, c);
    const tryAnother = again(other ? "Try another version" : "Try this exam level again");
    const heading = fin.heading, text = esc(fin.text).replace(/^(Exam level \d passed: 100% on this attempt\.|You've used your 3 attempts\. Moving on to exam level \d\.)/, "<strong>$1</strong>");
    let btns = fin.state === "open" ? link("em-continue", other ? base + "/" + other.variant : base + "/" + q.variant, "Try again")
      : link("em-continue em-next-rung", nextAfter(n), "Next exam level") + (fin.state === "moved-on" ? "" : tryAnother);
    if (asgCtx) btns = link("em-continue", assignmentHref(asgCtx.id), "Back to the assignment");
    else btns += link("em-secondary-link", "#home", "Back to exam sets");
    const lead = fin.score ? '<p class="em-finish-score">' + esc(fin.score) + "</p>" : "";
    return { passed: rs.passed && !asgCtx, finished: rs.finished, html: '<section class="em-finish" aria-labelledby="fin-h"><h3 id="fin-h" tabindex="-1">' + esc(heading) + "</h3>" +
      lead + '<p class="em-finish-rung">' + text + "</p>" +
      '<p class="em-finish-actions">' + btns + "</p></section>" };
  }
  // The summary's title: "done" only once the exam level is passed or moved on from (never while attempts are left).
  const levelDoneTitle = (q) => { const rs = X.rungStatus(packOf(q.id) || pack, q.rung, saved.attempts); return "Exam level " + q.rung + (rs.finished ? " done" : ": this attempt"); };
  const stepNotes = (st, filled) => (st.shown ? '<p class="em-note">Answer shown. Your first try is the one that counts, and tries at this step from now on aren\'t recorded.</p>'
    : st.shownBefore ? '<p class="em-note">You\'ve seen this answer before, so tries at this step are practice and aren\'t recorded.</p>'
      : st.practice ? '<p class="em-note">Practice: this try isn\'t recorded, and your score doesn\'t change.</p>' : "") +
    (filled ? '<p class="em-note">The correct answer is filled in, so you can carry on from it. Your own answer is the one that was recorded.</p>' : "") +
    (X.triesNote(st) ? '<p class="success">✓ ' + esc(X.triesNote(st)) + "</p>" : "");
  function markShown(qid, rung, step) {
    const id = X.shownId(qid, rung, step);
    saved.modelSeen[id] = true;
    persist();
    sendModelSeen(id);
  }
  const stepState = (qid, rung, step) => X.freshStep(!!saved.modelSeen[X.shownId(qid, rung, step)]);
  // The end of a rung: the steps shown or wrong first time, each with "Try this step again" (practice only).
  function summaryHtml(title, items, finishHtml) {
    const look = items.filter((i) => X.needsAnotherLook(i.st));
    return '<section class="em-summary" aria-labelledby="sum-h"><h3 id="sum-h" tabindex="-1">' + esc(title) + "</h3>" +
      (look.length ? "<p>Have another look at:</p><ul>" + look.map((i) => "<li><strong>" + esc(i.label) + '</strong> <span class="small">(' +
        (i.st.shown ? "answer shown" : "wrong first time") + ')</span> <button type="button" class="secondary" data-again="' + esc(i.key) + '">Try this step again</button></li>').join("") +
        '</ul><p class="small">Trying a step again is practice. It doesn\'t change your recorded score.</p>' : "<p>Every step was right first time.</p>") +
      "</section>" + finishHtml;
  }

  // Rung 1: Decode (rebuilt in EM1b, decision 21). Part 1, bullet to code: for each bullet, pick the line that earns its
  // mark (the wrong lines are real mistakes from the examiners' reports and mark schemes); the block is named after
  // answering. Part 2, mark it like an examiner: two short answers side by side; pick the one that earns the mark point,
  // and why. The answers are the rung question's own test answers, so the marker's gate checks them too. Each part is
  // one step (one record each: step 1 and step 2), so My exam scores adds them up. EM3: each part has the three buttons.
  // EM4: also a block pack's Spot it (3 bullets, 2 pairs). An option can be several lines (the lines under an if), with
  // its own ERL (erl), shown in a code box.
  let decodeState = null;
  function showDecode(q) {
    const d = q.activity;
    const answerCode = (id) => q.testAnswers.find((a) => a.id === id).code.trim();
    const pointOf = (id) => q.markPoints.find((m) => m.id === id);
    // Decision 24: the block's title and this question's bullet for that mark point (the bullet-to-code item with the
    // same mark point; its position is the bullet's).
    const bulletFor = (pointId) => q.bullets[d.bulletToCode.findIndex((item) => item.point === pointId)];
    const blockName = (pointId) => blockWithBullet(pointOf(pointId).block, bulletFor(pointId));
    const up = (w) => String(w).toUpperCase();
    const rightChoices = () => d.bulletToCode.map((it) => it.options.find((o) => o.right).code);
    const rightPicks = () => d.examiner.map((p) => ({ which: p.right, reason: p.reasons.find((r) => r.right).text }));
    if (!decodeState || decodeState.q !== q.id) {
      decodeState = { q: q.id, choices: [], part1: null, st1: stepState(q.id, 1, 1), filled1: false, part2Open: false, picks: d.examiner.map(() => ({})), part2: null,
        st2: stepState(q.id, 1, 2), filled2: false, finished: false };
    }
    const s = decodeState;
    const seconds = () => Math.round((Date.now() - viewStarted) / 1000);
    const optionOf = (c) => { for (const it of d.bulletToCode) { const o = it.options.find((x) => x.code === c); if (o) return o; } return { code: c }; };
    const codeHtml = (c) => {
      const o = optionOf(c);
      const multi = String(c).includes("\n");
      const text = showPython ? c : o.erl || (multi ? X.toErl(c, X.erlOpts(q)) : X.toErlLine(c, X.erlOpts(q)));
      return "<code" + (multi ? ' class="em-option-code"' : "") + ">" + highlight(text) + "</code>";
    };

    const part1Result = () => {
      const r = s.part1;
      return '<h3 tabindex="-1" id="p1-h">Part 1: ' + r.total + "/" + r.max + '</h3><ul class="em-points">' + r.points.map((p, i) => "<li>" + markIcon(p.correct) +
        '<span class="visually-hidden">' + markWord(p.correct) + ": </span><strong>Bullet " + (i + 1) + "</strong>" + (p.correct ? ": " + codeHtml(p.answer) : "") +
        ' <span class="small">Building block: ' + esc(blockName(p.point)) + "</span>" +
        (p.correct ? "" : '<p class="em-why">' + codeHtml(p.given) + ": " + esc(p.why) + "</p><p class=\"em-why\">Write this line instead: " + codeHtml(p.answer) + "</p>") + "</li>").join("") + "</ul>";
    };
    const part2Result = () => {
      const r = s.part2;
      return '<h3 tabindex="-1" id="p2-h">Part 2: ' + r.total + "/" + r.max + '</h3><ul class="em-points">' + d.examiner.map((pair, i) => {
        const w = r.points[2 * i], y = r.points[2 * i + 1];
        return "<li><strong>" + esc(pointOf(pair.point).text) + '</strong> <span class="small">Building block: ' + esc(blockName(pair.point)) + "</span>" +
          '<p class="em-why">' + markIcon(w.correct) + '<span class="visually-hidden">' + markWord(w.correct) + ": </span>" + (w.correct ? "Answer " + up(w.answer) + " earns it." : "Answer " + up(w.answer) + " earns it, not answer " + up(w.given) + ".") + "</p>" +
          '<p class="em-why">' + markIcon(y.correct) + '<span class="visually-hidden">' + markWord(y.correct) + ": </span>" + (y.correct ? "" : "The reason: ") + esc(y.answer) + "</p></li>";
      }).join("") + "</ul>";
    };

    const draw = () => {
      const part1 = '<form id="bullets-form" class="em-part" novalidate><h3>Part 1: Bullet to code</h3><p class="small">For each bullet, pick the line of code that earns its mark.</p>' +
        d.bulletToCode.map((item, i) => '<fieldset class="em-q"><legend>Bullet ' + (i + 1) + ": " + esc(q.bullets[i]) + "</legend>" +
          erlNote(item.options.filter((o) => !o.erl).map((o) => o.code).join("\n")) + X.sortedOptions(item).map((o) => '<label class="em-check em-code-option"><input type="radio" name="b' + i + '" value="' + esc(o.code) + '"' +
            (s.choices[i] === o.code ? " checked" : "") + (s.part1 ? " disabled" : "") + "> " + codeHtml(o.code) + "</label>").join("") + "</fieldset>").join("") + "</form>" +
        '<div id="part1-result" aria-live="polite">' + (s.part1 ? part1Result() : "") + stepNotes(s.st1, s.filled1) + "</div>" +
        actionsHtml(s.st1, { prefix: "p1-", check: "Check part 1", hideCheck: !!s.part1, next: s.st1.practice ? "Back to the summary" : "Next: mark it like an examiner" });
      const part2 = !s.part2Open ? "" : '<form id="examiner-form" class="em-part" novalidate><h3 id="p2-title" tabindex="-1">Part 2: Mark it like an examiner</h3>' +
        '<p class="small">Two students answered the question. For each mark, pick the answer that earns it, and why.</p>' +
        d.examiner.map((pair, i) => '<fieldset class="em-q"><legend>Mark: ' + esc(pointOf(pair.point).text) + "</legend>" +
          '<div class="em-answers">' + ["a", "b"].map((w) => '<figure><figcaption>Answer ' + up(w) + '</figcaption>' + erlNote(answerCode(pair[w])) + '<pre class="code">' + highlight(viewCode(answerCode(pair[w]), X.erlOpts(q))) + "</pre></figure>").join("") + "</div>" +
          '<fieldset class="em-q"><legend>Which answer earns this mark?</legend>' + ["a", "b"].map((w) => '<label class="em-check"><input type="radio" name="w' + i + '" value="' + w + '"' +
            (s.picks[i].which === w ? " checked" : "") + (s.part2 ? " disabled" : "") + "> Answer " + up(w) + "</label>").join("") + "</fieldset>" +
          '<fieldset class="em-q"><legend>Why?</legend>' + X.sortedReasons(pair).map((r) => '<label class="em-check"><input type="radio" name="r' + i + '" value="' + esc(r.text) + '"' +
            (s.picks[i].reason === r.text ? " checked" : "") + (s.part2 ? " disabled" : "") + "> " + esc(r.text) + "</label>").join("") + "</fieldset></fieldset>").join("") + "</form>" +
        '<div id="part2-result" aria-live="polite">' + (s.part2 ? part2Result() : "") + stepNotes(s.st2, s.filled2) + "</div>" +
        actionsHtml(s.st2, { prefix: "p2-", check: "Check part 2", hideCheck: !!s.part2, next: s.st2.practice ? "Back to the summary" : "Next: see your score" });
      const summary = !s.finished ? "" : summaryHtml(levelDoneTitle(q), [{ key: "1", label: "Part 1: Bullet to code", st: s.st1 }, { key: "2", label: "Part 2: Mark it like an examiner", st: s.st2 }],
        finishPanel(q, true).html);
      setView("<h2>" + esc(rungLabel(1)) + " – " + esc(q.title) + "</h2>" + paperHtml(q) + sayItSimplyHtml(q) + langToggleHtml() + part1 + part2 + summary, X.rungName(pack, 1));
      wireSayItSimply(q, 1);
      wireLangToggle(draw);
      // Choices are kept as they are made, so "Show in Python" doesn't lose them.
      app.querySelectorAll('#bullets-form input[type="radio"]').forEach((el) => el.addEventListener("change", () => { s.choices[+el.name.slice(1)] = el.value; }));
      app.querySelectorAll('#examiner-form input[type="radio"]').forEach((el) => el.addEventListener("change", () => {
        s.picks[+el.name.slice(1)][el.name[0] === "w" ? "which" : "reason"] = el.value;
      }));
      const focus = (id) => { const el = $(id); if (el) el.focus(); };
      const on = (id, f) => { const el = $(id); if (el) el.addEventListener("click", f); };
      // Enter in a part runs its check (never a page reload).
      [["bullets-form", "p1-check"], ["examiner-form", "p2-check"]].forEach(([f, b]) => { if ($(f)) $(f).addEventListener("submit", (e) => { e.preventDefault(); if ($(b)) $(b).click(); }); });
      // Part 1
      on("p1-check", () => {
        if (d.bulletToCode.some((_, i) => !s.choices[i])) { $("part1-result").innerHTML = '<p class="problem" role="alert">Pick a line for every bullet first.</p>'; return; }
        visit(q);
        s.part1 = X.markBullets(d, s.choices);
        if (X.stepRecorded(s.st1)) record({ questionId: q.id, rung: 1, step: 1, total: s.part1.total, max: s.part1.max, points: s.part1.points.map((p) => ({ id: p.id, awarded: p.correct ? 1 : 0, how: "auto" })),
          help: helpUsed, notes: [], pasteFlag: false, seconds: seconds() });
        s.st1 = X.afterCheck(s.st1, s.part1.total === s.part1.max);
        s.filled1 = false;
        draw();
        focus("p1-h");
      });
      on("p1-again", () => { s.part1 = null; s.choices = []; s.filled1 = false; draw(); const first = app.querySelector("#bullets-form input"); if (first) first.focus(); });
      on("p1-show", () => { s.choices = rightChoices(); s.part1 = X.markBullets(d, s.choices); s.st1 = X.afterShow(s.st1); s.filled1 = false; markShown(q.id, 1, 1); draw(); focus("p1-h"); });
      on("p1-next", () => {
        if (X.nextFillsIn(s.st1)) { s.choices = rightChoices(); s.part1 = X.markBullets(d, s.choices); s.filled1 = true; }
        if (s.st1.practice) { s.st1 = Object.assign({}, s.st1, { practice: false }); s.finished = true; draw(); focus("sum-h"); return; }
        s.part2Open = true;
        draw();
        focus("p2-title");
      });
      // Part 2
      on("p2-check", () => {
        if (s.picks.some((p) => !p.which || !p.reason)) { $("part2-result").innerHTML = '<p class="problem" role="alert">Pick an answer and a reason for every mark first.</p>'; return; }
        visit(q);
        s.part2 = X.markExaminer(d, s.picks);
        if (X.stepRecorded(s.st2)) record({ questionId: q.id, rung: 1, step: 2, total: s.part2.total, max: s.part2.max, points: s.part2.points.map((p) => ({ id: p.id, awarded: p.correct ? 1 : 0, how: "auto" })),
          help: helpUsed, notes: [], pasteFlag: false, seconds: seconds() });
        s.st2 = X.afterCheck(s.st2, s.part2.total === s.part2.max);
        s.filled2 = false;
        draw();
        focus("p2-h");
      });
      on("p2-again", () => { s.part2 = null; s.picks = d.examiner.map(() => ({})); s.filled2 = false; draw(); focus("p2-title"); });
      on("p2-show", () => { s.picks = rightPicks(); s.part2 = X.markExaminer(d, s.picks); s.st2 = X.afterShow(s.st2); s.filled2 = false; markShown(q.id, 1, 2); draw(); focus("p2-h"); });
      on("p2-next", () => {
        if (X.nextFillsIn(s.st2)) { s.picks = rightPicks(); s.part2 = X.markExaminer(d, s.picks); s.filled2 = true; }
        s.st2 = Object.assign({}, s.st2, { practice: false });
        s.finished = true;
        draw();
        focus("sum-h");
      });
      // "Try this step again" from the summary: practice, never recorded.
      app.querySelectorAll("button[data-again]").forEach((b) => b.addEventListener("click", () => {
        s.finished = false;
        if (b.dataset.again === "1") { s.st1 = Object.assign(X.freshStep(), { practice: true }); s.part1 = null; s.choices = []; s.filled1 = false; draw(); const first = app.querySelector("#bullets-form input"); if (first) first.focus(); }
        else { s.st2 = Object.assign(X.freshStep(), { practice: true }); s.part2 = null; s.picks = d.examiner.map(() => ({})); s.filled2 = false; draw(); focus("p2-title"); }
      }));
    };
    draw();
  }

  // Rung 2: Skeleton (Parsons, the practice page's behaviour: click or Enter moves a line, ◀ ▶ indent, ▲ ▼ move, ✕ removes).
  // EM3: the three buttons; Show answer and Next (on a wrong skeleton) put the lines in the right order.
  let parsons = null;
  function showSkeleton(q) {
    const sk = q.activity;
    const freshLines = () => {
      const items = sk.lines.map((l, i) => ({ id: "s" + i, text: l.trim() })).concat(sk.distractors.map((d, i) => ({ id: "d" + i, text: d.line.trim() })));
      for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
      return items;
    };
    if (!parsons || parsons.q !== q.id) parsons = { q: q.id, available: freshLines(), program: [], st: stepState(q.id, 2, null), result: "", filled: false };
    // The right skeleton: every needed line, in order, with its indent; the lines that aren't needed left to use.
    const putRight = () => {
      parsons.program = sk.lines.map((l, i) => ({ id: "s" + i, text: l.trim(), indent: Math.round((l.length - l.trimStart().length) / 4) }));
      parsons.available = sk.distractors.map((d, i) => ({ id: "d" + i, text: d.line.trim() }));
    };
    const draw = () => {
      const st = parsons.st;
      setView("<h2>" + esc(rungLabel(2)) + " – " + esc(q.title) + "</h2>" + paperHtml(q) + sayItSimplyHtml(q) + langToggleHtml() +
        '<p id="parsons-help" class="small">Click a line (or press Enter) to move it into your program. Use the arrow buttons, or Alt+↑/↓ to reorder and ←/→ to indent. Press Enter or Delete on a line in your program to remove it.</p>' +
        '<div class="parsons"><div class="parsons-col"><h3 id="avail-h">Lines to use</h3><ul id="p-avail" class="p-list" aria-labelledby="avail-h"></ul></div>' +
        '<div class="parsons-col"><h3 id="prog-h">Your program</h3><ul id="p-prog" class="p-list program" aria-labelledby="prog-h"></ul></div></div>' +
        '<div id="em-result" aria-live="polite">' + parsons.result + stepNotes(st, parsons.filled) + "</div>" +
        actionsHtml(st, { prefix: "sk-", next: asgCtx ? "Back to the assignment" : null, finish: finishPanel(q, st.tries > 0 || st.shown) }), X.rungName(pack, 2));
      wireSayItSimply(q, 2);
      wireLangToggle(draw);
      drawParsons();
      $("sk-check").addEventListener("click", () => checkSkeleton(q, sk, draw));
      if ($("sk-again")) $("sk-again").addEventListener("click", () => { parsons.available = freshLines(); parsons.program = []; parsons.result = ""; parsons.filled = false; draw(); $("p-avail").querySelector(".p-line").focus(); });
      if ($("sk-show")) $("sk-show").addEventListener("click", () => {
        putRight();
        parsons.st = X.afterShow(parsons.st);
        parsons.result = '<p class="success" tabindex="-1">The lines are now in the right order.</p>';
        markShown(q.id, 2, null);
        draw();
        $("em-result").firstChild.focus();
      });
      if ($("sk-next")) $("sk-next").addEventListener("click", () => {
        if (X.nextFillsIn(parsons.st)) { putRight(); parsons.filled = true; parsons.result = ""; }
        go(nextAfter(2));
      });
    };
    draw();
  }
  let parsonsFocus = null;
  function drawParsons() {
    const line = (l, inProgram) => {
      const indent = inProgram ? l.indent || 0 : 0;
      return '<li class="p-line" tabindex="0" draggable="false" data-id="' + l.id + '" aria-label="' + esc(viewLine(l.text)) + (inProgram ? ", indent " + indent : "") + '" aria-describedby="parsons-help">' +
        '<code style="--p-indent:' + indent * 2.5 + 'ch">' + highlight(viewLine(l.text)) + "</code>" +
        (inProgram ? '<span class="p-btns"><button type="button" tabindex="-1" data-act="out" aria-label="Indent less">◀</button><button type="button" tabindex="-1" data-act="in" aria-label="Indent more">▶</button>' +
          '<button type="button" tabindex="-1" data-act="up" aria-label="Move up">▲</button><button type="button" tabindex="-1" data-act="down" aria-label="Move down">▼</button>' +
          '<button type="button" tabindex="-1" data-act="remove" aria-label="Remove">✕</button></span>' : "") + "</li>";
    };
    $("p-avail").innerHTML = parsons.available.map((l) => line(l, false)).join("") || '<li class="p-empty">All lines used</li>';
    $("p-prog").innerHTML = parsons.program.map((l) => line(l, true)).join("") || '<li class="p-empty">Move lines here</li>';
    if (parsonsFocus) { const el = document.querySelector('.p-line[data-id="' + parsonsFocus + '"]'); if (el) el.focus(); parsonsFocus = null; }
  }
  function parsonsAction(id, act) {
    const inAvail = parsons.available.findIndex((l) => l.id === id);
    const list = inAvail >= 0 ? parsons.available : parsons.program;
    const i = inAvail >= 0 ? inAvail : parsons.program.findIndex((l) => l.id === id);
    if (i < 0) return;
    const l = list[i];
    const inProgram = list === parsons.program;
    if (act === "toggle") act = inProgram ? "remove" : "add";
    if (act === "add") { list.splice(i, 1); l.indent = 0; parsons.program.push(l); }
    else if (act === "remove") { list.splice(i, 1); delete l.indent; parsons.available.push(l); }
    else if (act === "up" && i > 0) list.splice(i - 1, 0, list.splice(i, 1)[0]);
    else if (act === "down" && i < list.length - 1) list.splice(i + 1, 0, list.splice(i, 1)[0]);
    else if (act === "in" && inProgram) l.indent = Math.min(4, (l.indent || 0) + 1);
    else if (act === "out" && inProgram) l.indent = Math.max(0, (l.indent || 0) - 1);
    parsonsFocus = id;
    drawParsons();
  }
  app.addEventListener("click", (e) => {
    const el = e.target.closest && e.target.closest(".p-line");
    if (!el || !parsons) return;
    const b = e.target.closest("button[data-act]");
    if (b) parsonsAction(el.dataset.id, b.dataset.act);
    else if (el.closest("#p-avail")) parsonsAction(el.dataset.id, "add");
  });
  app.addEventListener("keydown", (e) => {
    const el = e.target.classList && e.target.classList.contains("p-line") ? e.target : null;
    if (!el) return;
    const id = el.dataset.id, inProgram = !!el.closest("#p-prog");
    let handled = true;
    if (e.key === "Enter" || e.key === " ") parsonsAction(id, "toggle");
    else if ((e.key === "Delete" || e.key === "Backspace") && inProgram) parsonsAction(id, "remove");
    else if (e.altKey && e.key === "ArrowUp") parsonsAction(id, "up");
    else if (e.altKey && e.key === "ArrowDown") parsonsAction(id, "down");
    else if (e.key === "ArrowUp" && el.previousElementSibling) el.previousElementSibling.focus();
    else if (e.key === "ArrowDown" && el.nextElementSibling) el.nextElementSibling.focus();
    else if (e.key === "ArrowRight" && inProgram) parsonsAction(id, "in");
    else if (e.key === "ArrowLeft" && inProgram) parsonsAction(id, "out");
    else handled = false;
    if (handled) e.preventDefault();
  });
  // Checked as on the practice page: no line that isn't needed, no needed line left out, and the program's output on the
  // tests (t1, t2) is the same as the correct skeleton's. An empty program isn't a check (nothing to mark).
  async function checkSkeleton(q, sk, draw) {
    const res = $("em-result");
    const used = parsons.program.find((l) => l.id.startsWith("d"));
    const missing = parsons.available.some((l) => l.id.startsWith("s"));
    let ok = false, msg = "";
    if (!parsons.program.length) { res.innerHTML = '<p class="problem" role="alert">Move some lines into \'Your program\' first.</p>'; return; }
    visit(q);
    if (used) {
      const why = sk.distractors[+used.id.slice(1)].why;
      msg = "Your program uses a line that isn't needed: " + viewLine(used.text) + ". Move it back out. " + why.charAt(0).toUpperCase() + why.slice(1) + ".";
    } else if (missing) msg = "Some lines you need are still in 'Lines to use'. Move every needed line into your program.";
    else {
      res.innerHTML = '<p class="running">Checking…</p>';
      const code = parsons.program.map((l) => " ".repeat(4 * (l.indent || 0)) + l.text).join("\n");
      const tests = q.tests.filter((t) => ["t1", "t2"].includes(t.id));
      // Batch 6: each test's given code and random numbers first, as the marker runs them (C3's arrays, C7's quiz).
      const mine = await runTests(q, tests, code, true);
      const want = mine && await runTests(q, tests, sk.lines.join("\n"), true);
      if (!mine || !want) { res.innerHTML = '<p class="problem" role="alert">Python couldn\'t be loaded. Check your internet connection and reload the page.</p>'; return; }
      ok = mine.every((r, i) => !r.error && Checker.outputsMatch(r.output, want[i].output) && r.inputsLeft === want[i].inputsLeft);
      if (!ok) msg = mine.some((r) => r.error && /Indentation|Syntax/.test(r.error.type)) ? "Check the indentation. Indent the lines inside the loop once." : "You've picked all the right lines. Now check their order and indentation.";
    }
    if (X.stepRecorded(parsons.st)) record({ questionId: q.id, rung: 2, total: ok ? 1 : 0, max: 1, points: [{ id: "skeleton", awarded: ok ? 1 : 0, how: "auto" }], help: helpUsed, notes: [], pasteFlag: false, seconds: Math.round((Date.now() - viewStarted) / 1000) },
      parsons.program.map((l) => " ".repeat(4 * (l.indent || 0)) + l.text).join("\n"));
    parsons.st = X.afterCheck(parsons.st, ok);
    parsons.filled = false;
    parsons.result = ok ? '<p class="success" tabindex="-1">✓ Well done – the lines are in the right order.</p>' : '<p class="problem" role="alert" tabindex="-1">' + esc(msg) + "</p>";
    draw();
    $("em-result").firstChild.focus();
  }

  // Rung 3: Fill the gaps. Each gap is checked (accept / acceptPattern), then the completed program runs on t1 and t2.
  // EM3: the three buttons; Show answer and Next (when wrong) fill each gap from the rung question's model program.
  // EM4: also a block pack's Complete (activity.type "complete"): each gap can be typed in Python or ERL, a wrong gap gets
  // its own feedback line (a named mistake's, X.gapWhy), and there's a mark per gap (no "it runs" mark: with every gap
  // right the algorithm works, which the gate checks).
  let fillAnswers = null;
  function showFill(q) {
    const f = q.activity;
    const complete = f.type === "complete";
    const rightNow = () => (complete ? X.completeAnswers(f, showPython) : X.gapAnswers(f, q.modelPython) || f.gaps.map((g) => (g.accept || [""])[0]));
    if (!fillAnswers || fillAnswers.q !== q.id) fillAnswers = { q: q.id, a: f.gaps.map(() => ""), st: stepState(q.id, 3, null), result: "", filled: false };
    const draw = () => {
      const parts = (showPython ? f.code : X.fillErl(f, X.erlOpts(q))).split("____");
      let code = '<pre class="code fill-code">' + highlight(parts[0]);
      for (let i = 1; i < parts.length; i++) {
        const v = fillAnswers.a[i - 1];
        code += '<input type="text" class="blank" data-i="' + (i - 1) + '" value="' + esc(v) + '" aria-label="Gap ' + i + '" spellcheck="false" autocomplete="off" autocapitalize="off" style="width:' + Math.max(5, v.length + 2) + 'ch">' + highlight(parts[i]);
      }
      setView("<h2>" + esc(rungLabel(3)) + " – " + esc(q.title) + "</h2>" + paperHtml(q) + sayItSimplyHtml(q) + langToggleHtml() + erlNote(f.code) + code + "</pre>" +
        '<p class="small">' + (complete ? "Type each gap in Python or in OCR Exam Reference Language." : "Answer in Python. The checker accepts input() with or without int().") + "</p>" +
        '<div id="em-result" aria-live="polite">' + fillAnswers.result + stepNotes(fillAnswers.st, fillAnswers.filled) + "</div>" +
        actionsHtml(fillAnswers.st, { prefix: "fl-", next: asgCtx ? "Back to the assignment" : null, finish: finishPanel(q, fillAnswers.st.tries > 0 || fillAnswers.st.shown) }), X.rungName(pack, 3));
      wireSayItSimply(q, 3);
      wireLangToggle(draw);
      document.querySelectorAll(".blank").forEach((inp) => inp.addEventListener("input", () => { fillAnswers.a[+inp.dataset.i] = inp.value; inp.style.width = Math.max(5, inp.value.length + 2) + "ch"; }));
      $("fl-check").addEventListener("click", () => checkFill(q, f, rightNow(), draw));
      if ($("fl-again")) $("fl-again").addEventListener("click", () => {
        // Keep the right gaps; empty the others and go to the first of them.
        const ok = X.checkGaps(f, fillAnswers.a);
        fillAnswers.a = fillAnswers.a.map((v, i) => (ok[i] ? v : ""));
        fillAnswers.result = "";
        fillAnswers.filled = false;
        draw();
        const first = [...document.querySelectorAll(".blank")].find((b) => !b.value) || document.querySelector(".blank");
        if (first) first.focus();
      });
      if ($("fl-show")) $("fl-show").addEventListener("click", () => {
        fillAnswers.a = rightNow().slice();
        fillAnswers.st = X.afterShow(fillAnswers.st);
        fillAnswers.result = '<p class="success" tabindex="-1">Every gap is filled in with an answer that gets the mark.</p>';
        markShown(q.id, 3, null);
        draw();
        $("em-result").firstChild.focus();
      });
      if ($("fl-next")) $("fl-next").addEventListener("click", () => {
        if (X.nextFillsIn(fillAnswers.st)) { fillAnswers.a = rightNow().slice(); fillAnswers.filled = true; fillAnswers.result = ""; }
        go(nextAfter(3));
      });
    };
    draw();
  }
  async function checkFill(q, f, right, draw) {
    const res = $("em-result");
    if (fillAnswers.a.some((a) => !a.trim())) { res.innerHTML = '<p class="problem" role="alert">Fill in every gap before checking.</p>'; return; }
    visit(q);
    const gaps = X.checkGaps(f, fillAnswers.a);
    if (f.type === "complete") { // a block pack's Complete: a mark per gap, each wrong one with its own line
      const points = gaps.map((g, i) => ({ id: "gap" + (i + 1), awarded: g ? 1 : 0, how: "auto" }));
      const total = points.reduce((s, p) => s + p.awarded, 0);
      if (X.stepRecorded(fillAnswers.st)) record({ questionId: q.id, rung: 3, total, max: points.length, points, help: helpUsed, notes: [], pasteFlag: false, seconds: Math.round((Date.now() - viewStarted) / 1000) },
        X.fillCode(f, fillAnswers.a));
      fillAnswers.st = X.afterCheck(fillAnswers.st, total === points.length);
      fillAnswers.filled = false;
      fillAnswers.result = '<h3 tabindex="-1">Your mark: ' + total + "/" + points.length + '</h3><ul class="em-points">' +
        gaps.map((g, i) => "<li>" + markIcon(g) + '<span class="visually-hidden">' + markWord(g) + ": </span>Gap " + (i + 1) +
          (g ? "" : '<p class="em-why">' + esc(X.gapWhy(f.gaps[i], fillAnswers.a[i])) + " Write <code>" + esc(right[i]) + "</code>.</p>") + "</li>").join("") + "</ul>";
      draw();
      const h = $("em-result").querySelector("h3");
      if (h) h.focus();
      return;
    }
    let runOk = null;
    if (gaps.every(Boolean)) {
      res.innerHTML = '<p class="running">Running your program…</p>';
      const tests = f.tests.map((id) => q.tests.find((t) => t.id === id));
      // Batch 5 (C3): the question's given code (a test's own replaces it) runs first, as in the marker, so the arrays
      // exist; batch 6 (C7): and the test's random numbers.
      const code = X.fillCode(f, fillAnswers.a);
      const results = await runTests(q, tests, code, true);
      if (!results) { res.innerHTML = '<p class="problem" role="alert">Python couldn\'t be loaded. Check your internet connection and reload the page.</p>'; return; }
      runOk = tests.every((t, i) => X.runPasses(t, results[i]));
    }
    const points = gaps.map((g, i) => ({ id: "gap" + (i + 1), awarded: g ? 1 : 0, how: "auto" })).concat([{ id: "runs", awarded: runOk ? 1 : 0, how: "auto" }]);
    const total = points.reduce((s, p) => s + p.awarded, 0);
    if (X.stepRecorded(fillAnswers.st)) record({ questionId: q.id, rung: 3, total, max: points.length, points, help: helpUsed, notes: [], pasteFlag: false, seconds: Math.round((Date.now() - viewStarted) / 1000) },
      X.fillCode(f, fillAnswers.a));
    fillAnswers.st = X.afterCheck(fillAnswers.st, total === points.length);
    fillAnswers.filled = false;
    fillAnswers.result = '<h3 tabindex="-1">Your mark: ' + total + "/" + points.length + '</h3><ul class="em-points">' +
      gaps.map((g, i) => "<li>" + markIcon(g) + '<span class="visually-hidden">' + markWord(g) + ": </span>Gap " + (i + 1) +
        (g ? "" : ' isn\'t right. Write <code>' + esc(right[i]) + "</code>.") + "</li>").join("") +
      "<li>" + markIcon(runOk === true) + '<span class="visually-hidden">' + markWord(runOk === true) + ": </span>" +
      (runOk === null ? "The program runs on the tests once every gap is right." : runOk ? "The program works on the tests." : "The program doesn't stop on the stop value, or doesn't show the right total. Check each gap again.") + "</li></ul>";
    draw();
    const h = $("em-result").querySelector("h3");
    if (h) h.focus();
  }

  // Rung 4: one step at a time, in one editor, with Run (decision 12). Each step is checked by its rule straight away.
  // EM3: after a step's first check, Try again, Show answer (its correct code in the editor) and Next (on a wrong step,
  // the correct code goes in first, so the next step builds on working code). After the last step, the summary.
  let stepsCode = "";
  let stepsState = null;
  function showSteps(q) {
    const steps = q.activity.steps;
    if (!stepsState || stepsState.q !== q.id) stepsState = { q: q.id, idx: 0, st: steps.map((s) => stepState(q.id, 4, s.n)), result: "", filled: false, finished: false };
    const S = stepsState;
    const codeBefore = (i) => (i > 0 ? steps[i - 1].code : "");
    const draw = () => {
      const cur = S.finished ? null : steps[S.idx];
      const st = cur ? S.st[S.idx] : null;
      const icon = (i) => { const x = S.st[i]; return x.tries === 0 && !x.shown ? "" : x.firstOk ? markIcon(true) + '<span class="visually-hidden">right first time: </span>'
        : x.shown && x.firstOk === null ? '<span class="small">(answer shown)</span> ' : markIcon(false) + '<span class="visually-hidden">wrong first time: </span>'; };
      setView("<h2>" + esc(rungLabel(4)) + " – " + esc(q.title) + "</h2>" + paperHtml(q) +
        '<ol class="em-steps" id="em-steps">' + steps.map((s, i) => '<li class="em-step' + (cur && i === S.idx ? " em-step-now" : "") + '"' + (cur && i === S.idx ? ' aria-current="step"' : "") + ">" +
          icon(i) + esc(s.task) + "</li>").join("") + "</ol>" + editorHtml(stepsCode) +
        '<p><button type="button" class="secondary" id="run-btn">Run</button></p>' +
        '<div id="em-result" aria-live="polite">' + S.result + (st ? stepNotes(st, S.filled) : "") + "</div>" +
        (cur ? actionsHtml(st, { prefix: "st-", check: "Check step " + cur.n, checkAgain: "Check step " + cur.n + " again",
          next: st.practice ? "Back to the summary" : S.idx === steps.length - 1 ? "Next: see your score" : "Next: step " + steps[S.idx + 1].n }) :
          summaryHtml(levelDoneTitle(q), steps.map((s, i) => ({ key: String(i), label: "Step " + s.n + ": " + s.task, st: S.st[i] })),
            finishPanel(q, true).html)), X.rungName(pack, 4));
      wireEditor((v) => { stepsCode = v; }, pasteHandler(q.id, 4));
      $("run-btn").addEventListener("click", async () => {
        const t = q.tests[0];
        $("em-result").innerHTML = '<p class="running">Running…</p>';
        const r = await runTests(q, [Object.assign({}, t, { random: null })], editor.get(), false); // batch 6: with the given code (C3's arrays, C8's table)
        if (!r) { $("em-result").innerHTML = '<p class="problem" role="alert">Python couldn\'t be loaded. Check your internet connection and reload the page.</p>'; return; }
        const err = Checker.explainError(r[0].error);
        $("em-result").innerHTML = '<h3>Output</h3><p class="inputs">The user types: ' + esc(t.inputs.join(", then ")) + '</p><pre class="output">' + TaskView.showOutput(r[0].output) + "</pre>" + (err ? TaskView.errorBoxHtml(err) : "");
      });
      const setCode = (code) => { stepsCode = code; editor.set(code); };
      const on = (id, f) => { const el = $(id); if (el) el.addEventListener("click", f); };
      on("st-check", async () => {
        const i = S.idx, s = steps[i];
        visit(q);
        $("em-result").innerHTML = '<p class="running">Checking step ' + s.n + "…</p>";
        const code = editor.get();
        const r = await runner.mark(code, q, s.check);
        if (!r) { $("em-result").innerHTML = '<p class="problem" role="alert">Python couldn\'t be loaded. Check your internet connection and reload the page.</p>'; return; }
        // Code Python can't read (or that runs too long) is a wrong check, as before: the student can still go on.
        const unreadable = r.timeout || r.error || r.passed === null;
        const passed = !unreadable && !!r.passed;
        if (X.stepRecorded(S.st[i])) record({ questionId: q.id, rung: 4, step: s.n, stepsTotal: steps.length, total: passed ? 1 : 0, max: 1, points: [{ id: "step" + s.n, awarded: passed ? 1 : 0, how: "auto" }],
          help: false, notes: r.notes || [], pasteFlag: pasteFlagged, seconds: Math.round((Date.now() - viewStarted) / 1000) }, code);
        S.st[i] = X.afterCheck(S.st[i], passed);
        S.filled = false;
        const notes = (r.notes || []).filter((n) => X.NOTE_TEXT[n]).map((n) => '<p class="em-note">' + esc(X.NOTE_TEXT[n]) + "</p>").join("");
        const add = X.addedLines(codeBefore(i), s.code);
        S.result = (passed ? '<p class="success" tabindex="-1">✓ Step ' + s.n + " done.</p>"
          : '<p class="problem" role="alert" tabindex="-1">' + (unreadable ? esc(r.timeout ? X.NOTE_TEXT.timeout : "Python couldn't read your code, so this step couldn't be marked.") + " " : "") +
            "Not yet: " + esc(s.task.toLowerCase()) + ". " + (add.length ? "Add " + (add.length === 1 ? "this line" : "these lines") + ":" : "") + "</p>" +
            (add.length ? '<pre class="code">' + highlight(add.join("\n")) + "</pre>" : "") + '<p class="small">Run your code to see what it does.</p>') + notes;
        draw();
        $("em-result").firstChild.focus();
      });
      on("st-again", () => { S.result = ""; S.filled = false; draw(); const cm = document.querySelector(".CodeMirror"); if (cm && cm.CodeMirror) cm.CodeMirror.focus(); else $("editor").focus(); });
      on("st-show", () => {
        const i = S.idx;
        setCode(steps[i].code);
        S.st[i] = X.afterShow(S.st[i]);
        S.result = '<p class="success" tabindex="-1">The code for step ' + steps[i].n + " is in the editor.</p>";
        markShown(q.id, 4, steps[i].n);
        draw();
        $("em-result").firstChild.focus();
      });
      on("st-next", () => {
        const i = S.idx;
        const filled = X.nextFillsIn(S.st[i]);
        if (filled) setCode(steps[i].code);
        if (S.st[i].practice) { S.st[i] = Object.assign({}, S.st[i], { practice: false }); S.finished = true; }
        else if (i === steps.length - 1) S.finished = true;
        else S.idx = i + 1;
        S.result = "";
        S.filled = filled && !S.finished;
        draw();
        const h = $("sum-h") || $("em-steps");
        if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
      });
      // "Try this step again": the working code before that step, practice only.
      app.querySelectorAll("button[data-again]").forEach((b) => b.addEventListener("click", () => {
        const i = +b.dataset.again;
        S.idx = i;
        S.st[i] = Object.assign(X.freshStep(), { practice: true });
        S.finished = false;
        S.result = "";
        S.filled = false;
        setCode(codeBefore(i));
        draw();
      }));
    };
    draw();
  }

  // Code with its lines numbered as the student sees them (EM4: Read the ERL and Fix ask about line numbers). In ERL the
  // numbering includes the end lines ERL adds (endif), as an exam paper's code would.
  function numberedHtml(code, python, kind) {
    const lines = X.numberedLines(code, python, kind);
    const w = String(lines.length).length;
    return erlNote(code, python) + '<pre class="code em-numbered" tabindex="0">' + lines.map((l) => '<span class="em-ln">' + String(l.n).padStart(w, " ") + "</span>  " + highlight(l.text)).join("\n") + "</pre>";
  }

  // Rung 2 of a block pack: Read the ERL (EM4, decision 32). The code is shown in ERL only, numbered (no "Show in Python"
  // and no "Say it simply": the rung is practice in reading ERL). Two multiple-choice items, each wrong option with its
  // reason, and one typed "predict the output" (X.typedRight), checked together: one record, a point per item, and
  // decision 27's Try again, Show answer and Next.
  let readState = null;
  function showRead(q) {
    const act = q.activity;
    if (!readState || readState.q !== q.id) readState = { q: q.id, answers: act.items.map(() => ""), result: null, st: stepState(q.id, 2, null), filled: false };
    const S = readState;
    const rightAnswers = () => act.items.map((it) => (it.type === "typed" ? it.accept[0] : it.options.find((o) => o.right).text));
    const draw = () => {
      const r = S.result;
      setView("<h2>" + esc(rungLabel(2)) + " – " + esc(q.title) + "</h2>" +
        '<div class="exam-paper"><p class="exam-stem">' + esc(q.stem) + '</p><p class="small">The program, in OCR Exam Reference Language:</p>' + (act.erl ? numberedHtml(act.erl, true) : numberedHtml(act.code, false, X.erlOpts(q))) + "</div>" +
        '<form id="read-form" class="em-part" novalidate>' + act.items.map((it, i) => {
          const p = r ? r.points[i] : null;
          const body = it.type === "typed"
            ? '<label class="em-typed">Your answer <input type="text" name="i' + i + '" value="' + esc(S.answers[i]) + '" spellcheck="false" autocomplete="off" autocapitalize="off"' + (r ? " disabled" : "") + "></label>"
            : X.readOptions(it).map((o) => '<label class="em-check"><input type="radio" name="i' + i + '" value="' + esc(o.text) + '"' + (S.answers[i] === o.text ? " checked" : "") +
              (r ? " disabled" : "") + "> " + esc(o.text) + "</label>").join("");
          const fb = !p ? "" : '<p class="em-why">' + markIcon(p.correct) + '<span class="visually-hidden">' + markWord(p.correct) + ": </span>" +
            (p.correct ? "Right." : (p.why ? esc(p.why) + " " : "") + "The answer: <strong>" + esc(p.answer) + "</strong>") + "</p>";
          return '<fieldset class="em-q"><legend>' + (i + 1) + ". " + esc(it.prompt) + "</legend>" + body + fb + "</fieldset>";
        }).join("") + "</form>" +
        '<div id="em-result" aria-live="polite">' + (r ? '<h3 tabindex="-1" id="read-h">Your mark: ' + r.total + "/" + r.max + "</h3>" : "") + stepNotes(S.st, S.filled) + "</div>" +
        actionsHtml(S.st, { prefix: "rd-", hideCheck: !!r, next: asgCtx ? "Back to the assignment" : null, finish: finishPanel(q, !!r) }), X.rungName(pack, 2));
      app.querySelectorAll("#read-form input").forEach((el) => el.addEventListener(el.type === "radio" ? "change" : "input", () => { S.answers[+el.name.slice(1)] = el.value; }));
      $("read-form").addEventListener("submit", (e) => { e.preventDefault(); if ($("rd-check")) $("rd-check").click(); });
      const on = (id, f) => { const el = $(id); if (el) el.addEventListener("click", f); };
      const focus = (id) => { const el = $(id); if (el) el.focus(); };
      on("rd-check", () => {
        if (S.answers.some((a) => !String(a).trim())) { $("em-result").innerHTML = '<p class="problem" role="alert">Answer every question first.</p>'; return; }
        visit(q);
        S.result = X.markRead(act, S.answers);
        if (X.stepRecorded(S.st)) record({ questionId: q.id, rung: 2, total: S.result.total, max: S.result.max, points: S.result.points.map((p) => ({ id: p.id, awarded: p.correct ? 1 : 0, how: "auto" })),
          help: false, notes: [], pasteFlag: false, seconds: Math.round((Date.now() - viewStarted) / 1000) });
        S.st = X.afterCheck(S.st, S.result.total === S.result.max);
        S.filled = false;
        draw();
        focus("read-h");
      });
      // Try again keeps the right answers and empties the others.
      on("rd-again", () => { const ok = S.result.points.map((p) => p.correct); S.result = null; S.answers = S.answers.map((a, i) => (ok[i] ? a : "")); S.filled = false; draw(); const f = app.querySelector("#read-form input"); if (f) f.focus(); });
      on("rd-show", () => { S.answers = rightAnswers(); S.result = X.markRead(act, S.answers); S.st = X.afterShow(S.st); S.filled = false; markShown(q.id, 2, null); draw(); focus("read-h"); });
      on("rd-next", () => { if (X.nextFillsIn(S.st)) { S.answers = rightAnswers(); S.filled = true; } go(nextAfter(2)); });
    };
    draw();
  }

  // Rung 4 of a block pack: Fix (EM4, decision 32). The code, numbered, in ERL with "Show in Python". For each error the
  // student picks the line number (as shown) and types the corrected line in Python: a mark for the line, a mark for a
  // correction that works (X.fixPlan: put into the code with the other errors put right, then the question's tests run
  // by the marker, rule passes_tests). Variant C has two errors, so four marks. One record (step null).
  let fixState = null;
  function showFix(q) {
    const act = q.activity;
    const many = act.errors.length > 1;
    if (!fixState || fixState.q !== q.id) fixState = { q: q.id, picks: act.errors.map(() => ({ choice: "", text: "" })), result: null, st: stepState(q.id, 4, null), filled: false };
    const S = fixState;
    const picksOf = () => S.picks.map((p) => ({ line: /^\d+$/.test(p.choice) ? +p.choice : null, text: p.text }));
    const putRight = () => { S.picks = act.errors.map((e) => ({ choice: String(e.line), text: e.fix[0] })); };
    // Which error each pick is about, for its feedback: the one it names, else the errors no pick names, in order.
    const errorFor = () => {
      const plan = X.fixPlan(act, picksOf());
      const left = act.errors.filter((e) => !plan.some((p) => p.line === e.line));
      return plan.map((p) => (p.line != null ? act.errors.find((e) => e.line === p.line) : left.shift()));
    };
    const shownNumber = (py) => { const l = X.numberedLines(act.code, showPython, X.erlOpts(q)).find((x) => x.py === py); return l ? l.n : py; };
    const draw = () => {
      const lines = X.numberedLines(act.code, showPython, X.erlOpts(q));
      const r = S.result;
      const errs = r ? errorFor() : [];
      setView("<h2>" + esc(rungLabel(4)) + " – " + esc(q.title) + "</h2>" +
        '<div class="exam-paper"><p class="exam-stem">' + esc(q.stem) + "</p><p>" + (many ? "For each error, give" : "Give") +
        " the line number and write the line so that it works.</p>" + '<p class="exam-marks">[' + q.marks + "]</p></div>" +
        langToggleHtml() + numberedHtml(act.code, showPython, X.erlOpts(q)) +
        '<form id="fix-form" class="em-part" novalidate>' + act.errors.map((_, i) => {
          const pick = S.picks[i];
          let fb = "";
          if (r) {
            const e = errs[i], lp = r.points[2 * i], fp = r.points[2 * i + 1];
            fb = '<p class="em-why">' + markIcon(lp.correct) + '<span class="visually-hidden">' + markWord(lp.correct) + ": </span>" +
              (lp.correct ? "Line " + shownNumber(e.line) + " is the error." : "The error is on line " + shownNumber(e.line) + ".") + "</p>" +
              '<p class="em-why">' + markIcon(fp.correct) + '<span class="visually-hidden">' + markWord(fp.correct) + ": </span>" +
              (fp.correct ? "Your corrected line works." : esc(e.why) + " Write: <code>" + highlight(e.fix[0]) + "</code>") + "</p>";
          }
          return '<fieldset class="em-q"><legend>' + (many ? "Error " + (i + 1) : "The error") + "</legend>" +
            '<p><label>Line number <select name="l' + i + '"' + (r ? " disabled" : "") + '><option value="">Choose</option>' +
            lines.map((l) => { const v = l.py == null ? "x" + l.n : String(l.py); return '<option value="' + v + '"' + (pick.choice === v ? " selected" : "") + ">" + l.n + "</option>"; }).join("") +
            "</select></label></p>" +
            '<p><label class="em-fix-text">Corrected line (Python) <input type="text" name="t' + i + '" value="' + esc(pick.text) + '" spellcheck="false" autocomplete="off" autocapitalize="off"' + (r ? " disabled" : "") + "></label></p>" +
            fb + "</fieldset>";
        }).join("") + "</form>" +
        '<div id="em-result" aria-live="polite">' + (r ? '<h3 tabindex="-1" id="fix-h">Your mark: ' + r.total + "/" + r.max + "</h3>" : "") + stepNotes(S.st, S.filled) + "</div>" +
        actionsHtml(S.st, { prefix: "fx-", hideCheck: !!r, next: asgCtx ? "Back to the assignment" : null, finish: finishPanel(q, !!r) }), X.rungName(pack, 4));
      wireLangToggle(draw);
      app.querySelectorAll("#fix-form select, #fix-form input").forEach((el) => el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        const i = +el.name.slice(1);
        if (el.name[0] === "l") S.picks[i].choice = el.value; else S.picks[i].text = el.value;
      }));
      $("fix-form").addEventListener("submit", (e) => { e.preventDefault(); if ($("fx-check")) $("fx-check").click(); });
      const on = (id, f) => { const el = $(id); if (el) el.addEventListener("click", f); };
      const focus = (id) => { const el = $(id); if (el) el.focus(); };
      on("fx-check", async () => {
        const res = $("em-result");
        if (S.picks.some((p) => !p.choice || !p.text.trim())) { res.innerHTML = '<p class="problem" role="alert">Choose a line number and write the corrected line' + (many ? " for every error" : "") + " first.</p>"; return; }
        visit(q);
        res.innerHTML = '<p class="running">Checking your corrections…</p>';
        const picks = picksOf();
        const plan = X.fixPlan(act, picks);
        const passed = [];
        for (const pl of plan) {
          let ok = false;
          for (const prog of pl.programs) {
            const m = await runner.mark(prog.code, q, { rule: "passes_tests", tests: act.tests });
            if (!m) { res.innerHTML = '<p class="problem" role="alert">Python couldn\'t be loaded. Check your internet connection and reload the page.</p>'; return; }
            if (m.passed) { ok = true; break; }
          }
          passed.push(ok);
        }
        S.result = X.markFix(act, picks, passed);
        // The code sent when marks were lost: the student's lines put in where they said.
        const mine = picks.reduce((c, p) => (p.line ? X.withLine(c, p.line, p.text) : c), act.code);
        if (X.stepRecorded(S.st)) record({ questionId: q.id, rung: 4, total: S.result.total, max: S.result.max, points: S.result.points.map((p) => ({ id: p.id, awarded: p.correct ? 1 : 0, how: "auto" })),
          help: false, notes: [], pasteFlag: false, seconds: Math.round((Date.now() - viewStarted) / 1000) }, mine);
        S.st = X.afterCheck(S.st, S.result.total === S.result.max);
        S.filled = false;
        draw();
        focus("fix-h");
      });
      on("fx-again", () => { S.result = null; S.filled = false; draw(); const f = app.querySelector("#fix-form select"); if (f) f.focus(); });
      on("fx-show", () => { putRight(); S.result = X.markFix(act, picksOf(), act.errors.map(() => true)); S.st = X.afterShow(S.st); S.filled = false; markShown(q.id, 4, null); draw(); focus("fix-h"); });
      on("fx-next", () => { if (X.nextFillsIn(S.st)) { putRight(); S.filled = true; } go(nextAfter(4)); });
    };
    draw();
  }

  // Rung 5: a full question, as in the exam. Editor only (no Run, decision 12). Marked by exam_marker.py on Submit.
  const drafts = {};
  // mixedCtx (EM5): the mixed set this question is in ({ set, n }): its heading, records (rec.set "mixed", its setId),
  // the blocks named only after marking, and Move on to the set's next question. null for a pack's full question.
  let mixedCtx = null;
  function showQuestion(q) {
    const seen = !!saved.modelSeen[q.id];
    const mx = mixedCtx;
    reportCtx = { q, rung: 5, step: () => null };
    setView((mx ? '<p class="small em-count">Mixed set: question ' + mx.n + " of " + mx.set.questions.length + "</p>" : "") + '<h2>' + esc(q.title) + "</h2>" +
      // "Practise my weak spots": one line, and no building block named until the question is marked.
      (mx && mx.set.weak ? '<p class="em-note">Picked from the building blocks you have scored lowest on.</p>' : "") +
      (mx && mx.n === 1 && mx.set.addedCore ? '<p class="em-note">The building blocks you chose don\'t cover the core combination (input, a loop, a check, a total and an output), so a core-combination question has been added: every set has at least one.</p>' : "") +
      (mx && mx.n === 1 && mx.set.short ? '<p class="em-note">There aren\'t ' + mx.set.size + " questions for those building blocks yet, so this set has " + mx.set.questions.length + ".</p>" : "") +
      paperHtml(q) +
      (seen ? '<p class="notice">You have seen the model answer, so these tries are practice only and aren\'t recorded.</p>' : "") +
      editorHtml(drafts[q.id] || "") + '<p><button type="button" class="primary" id="submit-btn">Submit</button></p><div id="em-result" aria-live="polite"></div>', q.title);
    wireEditor((v) => { drafts[q.id] = v; }, pasteHandler(q.id, 5));
    $("submit-btn").addEventListener("click", () => submitQuestion(q));
  }
  async function submitQuestion(q) {
    const res = $("em-result");
    const code = editor.get();
    if (!code.trim()) { res.innerHTML = '<p class="problem" role="alert">Write your answer in the editor first.</p>'; return; }
    visit(q);
    $("submit-btn").disabled = true;
    res.innerHTML = '<p class="running">Marking your answer…</p>';
    let r = await runner.mark(code, q);
    $("submit-btn").disabled = false;
    if (!r) { res.innerHTML = '<p class="problem" role="alert">Python couldn\'t be loaded, so your answer can\'t be marked. Check your internet connection and reload the page.</p>'; return; }
    if (r.error) { res.innerHTML = '<p class="problem" role="alert">The marker couldn\'t be loaded, so your answer can\'t be marked. Reload the page and try again.</p>'; return; }
    if (r.timeout) r = { points: q.markPoints.map((m) => ({ id: m.id, awarded: null, status: "unsure", reason: "timeout", feedback: m.feedback })), total: 0, max: q.marks, notes: ["timeout"] };
    const practice = !!saved.modelSeen[q.id];
    const points = r.points.map((p) => Object.assign({ id: p.id, awarded: p.awarded, how: p.status === "unsure" ? "unsure" : "auto" }, p.misconception ? { misconception: p.misconception } : {}));
    // The always-true loop test (decision 21) is recorded as a note too, so the teacher's page can count it (EM2).
    const notes = r.notes.concat(r.points.some((p) => p.misconception === "always-true-or") ? [X.ALWAYS_TRUE_NOTE] : []);
    const rec = practice ? null : record(Object.assign({ questionId: q.id, rung: 5, total: r.total, autoTotal: r.total, max: r.max, points, help: false, notes, pasteFlag: pasteFlagged,
      seconds: Math.round((Date.now() - viewStarted) / 1000) }, mixedCtx ? { set: X.MIXED_SET, setId: mixedCtx.set.id } : {}), code);
    showMarks(q, r, rec);
  }
  function showMarks(q, r, rec) {
    const res = $("em-result");
    const byId = Object.fromEntries(q.markPoints.map((m) => [m.id, m]));
    const total = () => r.points.reduce((s, p) => s + (p.awarded || 0), 0);
    const mx = mixedCtx;
    const draw = () => {
      res.innerHTML = '<h3 tabindex="-1">Your mark: ' + total() + "/" + r.max + "</h3>" +
        // A mixed set names the blocks only after marking (decision 11).
        (mx ? '<p class="em-blocks-used">Building blocks this question used: ' + packOf(q.id).blocks.map((b) => esc(blockTitle(b))).join(", ") + ".</p>" : "") +
        r.notes.filter((n) => X.NOTE_TEXT[n]).map((n) => '<p class="em-note">' + esc(X.NOTE_TEXT[n]) + "</p>").join("") +
        '<ul class="em-points">' + r.points.map((p) => {
          const m = byId[p.id];
          const ok = p.awarded === 1 ? true : p.awarded === 0 ? false : null;
          let html = "<li>" + markIcon(ok) + '<span class="visually-hidden">' + markWord(ok) + ": </span><strong>" + esc(m.text) + "</strong>" + (p.self ? ' <span class="small">(you checked this yourself)</span>' : "");
          // The marker's feedback line: the mark point's own, or the one for a mistake it named (decision 21).
          if (ok === false) html += '<p class="em-feedback">' + esc(p.feedback || m.feedback) + "</p>";
          if (ok === null) html += '<div class="em-self"><p>Check this one yourself. In the model answer:</p><pre class="code">' + highlight(q.modelPython.trim()) + "</pre>" +
            '<p><strong>Does your answer do this?</strong> ' + esc(m.text) + '</p><p><button type="button" class="secondary" data-self="1" data-id="' + esc(p.id) + '">Yes</button> ' +
            '<button type="button" class="secondary" data-self="0" data-id="' + esc(p.id) + '">No</button></p></div>';
          return html + "</li>";
        }).join("") + "</ul>" +
        (mx ? "" : '<section class="em-finish" aria-labelledby="fin-h"><h3 id="fin-h">Question finished</h3><p class="em-finish-score">Your score this attempt: <strong>' + total() + " of " + r.max + " mark" + (r.max === 1 ? "" : "s") + "</strong>.</p>" +
          '<p class="em-finish-rung">' + (X.rungStatus(pack, 5, saved.attempts).passed ? "<strong>Exam level 5 passed: exam set " + esc(pack.id) + " completed.</strong>" : "<strong>Exam level 5 not passed yet</strong> (" + esc(X.rungStatusText(X.rungStatus(pack, 5, saved.attempts))) + "). Exam level 5 is passed with 80% or more first time across 3 attempts.") + "</p>" +
          '<p class="small">Another question, or trying this one again, is your choice.</p></section>') +
        '<p class="em-after"><button type="button" class="secondary" id="retry-btn">Retry</button> <button type="button" class="secondary" id="model-btn">See the model answer and mark scheme</button> ' +
        '<button type="button" class="primary" id="next-btn">' + (mx ? "Move on" : "Try another question") + '</button>' + (mx ? "" : ' <a class="em-secondary-link" href="#home">Back to exam sets</a>') + '</p><div id="em-model"></div>';
      res.querySelectorAll("button[data-self]").forEach((b) => b.addEventListener("click", () => {
        const p = r.points.find((x) => x.id === b.dataset.id);
        p.awarded = +b.dataset.self;
        p.self = true;
        if (rec) {
          const rp = rec.points.find((x) => x.id === p.id);
          rp.awarded = p.awarded;
          rp.how = "self";
          rec.total = total();
          persist();
          // Every point checked: the attempt goes to the server now (backend mode), with the self-checks in it.
          if (held && held.rec === rec && !rec.points.some((x) => x.how === "unsure")) releaseHeld();
        }
        draw();
        res.querySelector("h3").focus();
      }));
      $("retry-btn").addEventListener("click", () => { keepVisit = true; route(); }); // EM5: the same time through
      $("model-btn").addEventListener("click", () => {
        releaseHeld(); // this attempt was made before the model answer: it still counts
        saved.modelSeen[q.id] = true;
        persist();
        sendModelSeen(q.id); // backend mode: the server refuses later tries at this question too (decision 9)
        $("em-model").innerHTML = '<h3 tabindex="-1">Model answer</h3><h4>Python</h4><pre class="code">' + highlight(q.modelPython.trim()) + "</pre>" +
          '<h4>OCR Exam Reference Language</h4>' + erlNote(q.modelERL, false) + '<pre class="code">' + highlight(q.modelERL.trim()) + "</pre>" +
          '<h3>Mark scheme</h3><ol class="em-scheme">' + q.markPoints.map((m) => "<li>" + esc(m.text) + "</li>").join("") + "</ol>" +
          (q.guidance && q.guidance.length ? '<h4>Marking guidance</h4><ul>' + q.guidance.map((g) => "<li>" + esc(g) + "</li>").join("") + "</ul>" : "") +
          '<p class="small">You can still retry, but from now on your tries at this question are practice only and aren\'t recorded.</p>';
        $("em-model").querySelector("h3").focus();
      });
      // Move on (EM4): the pool's question done least, other than this one; when this was the last of them, the pack.
      $("next-btn").addEventListener("click", () => {
        if (mx) { location.hash = mx.n < mx.set.questions.length ? "#mixed/" + (mx.n + 1) : "#mixed/end"; return; }
        const nextQ = X.poolShown(pack, saved.attempts, saved.visits).find((x) => x.id !== q.id);
        go(nextQ ? "#q/" + nextQ.id : "#pack/" + pack.id);
      });
    };
    draw();
    res.querySelector("h3").focus();
  }

  // ---------- Mixed sets (EM5; decisions 11 and 19) ----------
  // The student ticks blocks ("All tier 1" and "All" shortcuts) and a size (3, 5 or 8). The questions come from the rung
  // 5 pools of those blocks' packs and the combination packs they cover, at least one core combination, tier 1 more
  // often, the least done first (X.pickMixed). No Run, no timer, no block named until after marking; Retry, the model
  // answer and Move on as for any full question. Counts for the leaderboard, homework and the pack's secured score, but
  // not rung progress. The set in progress is kept in this browser (saved.mixed), so it carries on after a reload.
  const MIXED_SIZES = [3, 5, 8];
  // The building blocks and how many questions: the same picker for Mixed sets and Paper practice.
  function pickerHtml(chosen, sizes, size) {
    const live = X.livePacks(data.packs);
    const hasQuestions = (b) => live.some((p) => X.kindOf(p) === "block" && p.blocks[0] === b);
    return '<fieldset><legend>Building blocks</legend>' +
      '<p class="em-mixed-shortcuts"><button type="button" class="secondary" id="mx-tier1">All Core</button> <button type="button" class="secondary" id="mx-all">All</button> <button type="button" class="secondary" id="mx-none">None</button></p>' +
      '<ul class="em-mixed-blocks">' + data.teachingOrder.map((id) => {
        const b = blockById[id];
        return '<li><label class="em-check"><input type="checkbox" name="block" value="' + esc(id) + '" data-tier="' + b.tier + '"' + (chosen.includes(id) ? " checked" : "") + "> " +
          esc(b.display.title) + ' <span class="small">(' + X.TIER_NAMES[b.tier] + (hasQuestions(id) ? "" : ", no questions of its own yet") + ")</span></label></li>";
      }).join("") + "</ul></fieldset>" +
      '<fieldset><legend>How many questions?</legend>' + sizes.map((n) => '<label class="em-check"><input type="radio" name="size" value="' + n + '"' + (n === size ? " checked" : "") + "> " + n + "</label>").join(" ") + "</fieldset>";
  }
  const coreTierBlocks = () => data.teachingOrder.filter((b) => (blockById[b] || {}).tier === 1);
  // start(chosen, size) once at least one block is ticked.
  function wirePicker(start) {
    const boxes = () => [...app.querySelectorAll('input[name="block"]')];
    $("mx-tier1").addEventListener("click", () => boxes().forEach((c) => { c.checked = c.dataset.tier === "1"; }));
    $("mx-all").addEventListener("click", () => boxes().forEach((c) => { c.checked = true; }));
    $("mx-none").addEventListener("click", () => boxes().forEach((c) => { c.checked = false; }));
    $("mixed-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const chosen = boxes().filter((c) => c.checked).map((c) => c.value);
      const size = Number((app.querySelector('input[name="size"]:checked') || {}).value);
      if (!chosen.length) { pickerProblem("Tick at least one building block."); return; }
      start(chosen, size);
    });
  }
  function pickerProblem(text) { const msg = $("mixed-msg"); msg.textContent = text; msg.hidden = false; }
  const newSetId = (letter) => letter + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
  function showMixedSetup() {
    const cur = saved.mixed && !saved.mixed.done ? saved.mixed : null;
    const last = (saved.mixed && saved.mixed.chosen) || coreTierBlocks();
    setView("<h2>Mixed sets</h2><p>Exam-style questions from the building blocks you choose, mixed up as in the exam. The building blocks aren't named until each question is marked. There's no Run button and no timer.</p>" +
      (cur ? '<p class="notice">You have a set in progress: <a href="#mixed/' + Math.min(cur.questions.length, cur.reached || 1) + '">carry on (question ' + Math.min(cur.questions.length, cur.reached || 1) + " of " + cur.questions.length + ")</a>, or start a new one below.</p>" : "") +
      '<form id="mixed-form" novalidate>' + pickerHtml(last, MIXED_SIZES, (saved.mixed && saved.mixed.size) || 5) +
      '<p><button type="submit" class="primary">Start the set</button></p><p id="mixed-msg" role="alert" class="problem" hidden></p></form>' +
      '<p class="small">Every set has at least one core-combination question (input, a loop, a check, a total and an output), as in the last question of every Paper 2. Core building blocks come up more often, and questions you\'ve done least come first. A mixed set counts for the leaderboard, homework and each exam set\'s secured score, but not for passing exam levels.</p>', "Mixed sets");
    wirePicker((chosen, picked) => {
      const size = picked || 5;
      const pick = X.pickMixed(data, chosen, size, saved.attempts, saved.visits);
      if (!pick.questions.length) { pickerProblem("There are no questions for those building blocks yet. Tick some more."); return; }
      saved.mixed = { id: newSetId("m"), at: new Date().toISOString(), chosen, size,
        questions: pick.questions, addedCore: pick.addedCore, short: pick.short, reached: 1, done: false };
      persist();
      location.hash = "#mixed/1";
    });
  }

  // "Practise my weak spots": a mixed set of 5 from the building blocks with the lowest first-attempt scores (X.pickWeak).
  // It is a mixed set in every other way, so its records count as one.
  function showWeak() {
    const pick = X.pickWeak(data, saved.attempts, saved.visits);
    if (!pick) {
      setView("<h2>Practise my weak spots</h2><p>Answer a few more questions first, then this will pick your weakest building blocks.</p>" +
        '<p class="small">It needs at least ' + X.WEAK_MIN_QUESTIONS + " full questions (exam level 5) answered in each of " + X.WEAK_MIN_BLOCKS + " building blocks' exam sets.</p>" +
        '<p><a class="em-continue" href="#mixed">Start a mixed set</a> <a href="#home">Back to the exam sets</a></p>', "Practise my weak spots");
      return;
    }
    const before = saved.mixed || {};
    // chosen and size stay as the student last set them on Mixed sets, so the ticks there don't give the blocks away.
    saved.mixed = { id: newSetId("m"), at: new Date().toISOString(), chosen: before.chosen, size: before.weak ? before.size : before.size || X.WEAK_SIZE,
      questions: pick.questions, addedCore: false, short: false, weak: true, reached: 1, done: false };
    persist();
    location.replace("#mixed/1");
  }

  // ---------- Paper practice: write on paper, then mark it yourself ----------
  // A set of 1, 3 or 5 full questions (the Mixed sets picker). Each question has two stages: the question alone, then,
  // after "I've finished writing", the model answer and a Got it / Not got it for every mark. Recorded as an attempt
  // with every mark self-marked and no code (X.PAPER_SET), which counts for homework and nothing else. Opening the
  // answer is the same as "See the model answer" (decision 9): from then on that question's tries aren't recorded.
  const PAPER_SIZES = [1, 3, 5];
  const paperLines = (marks) => Math.min(22, 2 * marks + 8); // ruled lines on the printout: most questions fit one sheet
  function showPaperSetup() {
    const cur = saved.paper && !saved.paper.done ? saved.paper : null;
    const at = cur ? Math.min(cur.questions.length, cur.reached || 1) : 0;
    setView("<h2>Paper practice</h2><p>The exam is written on paper. Answer full questions on paper, then see the model answer and mark your own work.</p>" +
      (cur ? '<p class="notice">You have paper practice in progress: <a href="#paper/' + at + '">carry on (question ' + at + " of " + cur.questions.length + ")</a>, or start again below.</p>" : "") +
      '<form id="mixed-form" novalidate>' + pickerHtml((saved.paper && saved.paper.chosen) || coreTierBlocks(), PAPER_SIZES, (saved.paper && saved.paper.size) || 1) +
      '<p><button type="submit" class="primary">Start paper practice</button></p><p id="mixed-msg" role="alert" class="problem" hidden></p></form>' +
      '<p class="small">A set of 3 or 5 has at least one core-combination question, and questions you\'ve done least come first. Paper practice counts for homework. You mark it yourself, so it doesn\'t count for the leaderboard, exam levels or secured scores. Once you have seen a question\'s model answer, typed attempts at that question are practice only.</p>', "Paper practice");
    wirePicker((chosen, picked) => {
      const size = picked || 1;
      const pick = X.pickMixed(data, chosen, size, saved.attempts, saved.visits, null, { seen: saved.modelSeen, forceCore: size > 1 });
      if (!pick.questions.length) { pickerProblem("There are no questions for those building blocks yet. Tick some more."); return; }
      saved.paper = { id: newSetId("p"), chosen, size, questions: pick.questions, short: pick.short, reached: 1, items: {}, done: false };
      persist();
      location.hash = "#paper/1";
    });
  }
  function showPaper(which) {
    const set = saved.paper;
    const n = set && set.questions ? Math.max(1, Math.min(set.questions.length, which)) : 0;
    const q = n ? questionById(set.questions[n - 1]) : null;
    if (!q) { showPaperSetup(); return; }
    set.reached = Math.max(set.reached || 1, n);
    persist();
    pack = packOf(q.id);
    reportCtx = { q, rung: 5, step: () => null, attemptId: () => (set.items[q.id] || {}).recordId };
    const head = '<p class="small em-count">Paper practice: question ' + n + " of " + set.questions.length + "</p><h2>" + esc(q.title) + "</h2>";
    const item = set.items[q.id];
    if (!item) showPaperQuestion(q, set, head);
    else if (!item.submitted) showPaperMarking(q, set, item, head);
    else showPaperResult(q, set, n, item, head);
  }
  function showPaperQuestion(q, set, head) {
    setView(head +
      (saved.modelSeen[q.id] ? '<p class="notice em-noprint">You have seen this question\'s model answer before, so your marks for it won\'t be recorded. It is still good practice.</p>' : "") +
      (set.short && set.questions[0] === q.id ? '<p class="em-note em-noprint">There aren\'t ' + set.size + " questions for those building blocks yet, so this set has " + set.questions.length + ".</p>" : "") +
      '<p class="em-paper-say em-noprint">Write your answer on paper. Don\'t open the answer until you\'ve finished.</p>' +
      paperHtml(q) +
      '<div class="em-lines" aria-hidden="true">' + "<div></div>".repeat(paperLines(q.marks)) + "</div>" +
      '<p class="em-after em-noprint"><button type="button" class="secondary" id="print-btn">Print this question</button> <button type="button" class="primary" id="finished-btn">I\'ve finished writing</button></p>', q.title);
    document.body.classList.add("em-paper-print"); // styles.css: the printed sheet is the question and lines
    $("print-btn").addEventListener("click", () => print());
    $("finished-btn").addEventListener("click", () => {
      const at = new Date().toISOString();
      const recordable = !saved.modelSeen[q.id];
      visit(q);
      set.items[q.id] = { finishedAt: at, recordable, choices: {}, submitted: false };
      saved.modelSeen[q.id] = true;
      persist();
      sendModelSeen(q.id, recordable ? at : undefined);
      route();
    });
  }
  function showPaperMarking(q, set, item, head) {
    const guidance = X.studentGuidance(q);
    const slips = X.slipsFor(q);
    setView(head + '<details class="em-paper-again"><summary>See the question again</summary>' + paperHtml(q) + "</details>" +
      '<h3 id="paper-model-h" tabindex="-1">Model answer</h3><pre class="code" tabindex="0">' + highlight(q.modelPython.trim()) + "</pre>" +
      '<p><button type="button" class="secondary em-erl-btn" aria-expanded="false" aria-controls="paper-erl">Show ERL</button></p>' +
      '<div id="paper-erl" class="em-erl" hidden><p class="em-block-label">In OCR Exam Reference Language:</p>' + erlNote(q.modelERL, false) + '<pre class="code" tabindex="0">' + highlight(q.modelERL.trim()) + "</pre></div>" +
      (slips.length ? "<h3>Check yourself for these slips</h3><ul class=\"em-slips\">" + slips.map((s) => "<li><strong>" + esc(s.what) + '</strong><br><span class="small">' + esc(s.feedback) + "</span></li>").join("") + "</ul>" : "") +
      "<h3>Mark your answer</h3><p>Only tick a mark if your answer earned it. In the exam, an examiner will mark it.</p>" +
      (guidance.length ? '<h4>What is allowed and what is ignored</h4><ul class="em-guidance">' + guidance.map((g) => "<li>" + esc(g) + "</li>").join("") + "</ul>" : "") +
      '<form id="paper-form" novalidate>' + q.markPoints.map((m, i) => '<fieldset class="em-q"><legend>Mark ' + (i + 1) + ": " + esc(m.text) + "</legend>" +
        [["1", "Got it"], ["0", "Not got it"]].map(([v, label]) => '<label class="em-check em-inline"><input type="radio" name="m' + i + '" value="' + v + '"' + (String(item.choices[m.id]) === v ? " checked" : "") + "> " + label + "</label>").join("") +
        "</fieldset>").join("") +
      '<p class="em-after"><button type="submit" class="primary">Submit my marks</button></p><p id="paper-msg" class="problem" role="alert" hidden></p></form>', q.title);
    app.querySelectorAll('#paper-form input[type="radio"]').forEach((el) => el.addEventListener("change", () => {
      item.choices[q.markPoints[+el.name.slice(1)].id] = +el.value;
      persist();
    }));
    $("paper-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const missing = q.markPoints.findIndex((m) => item.choices[m.id] !== 0 && item.choices[m.id] !== 1);
      if (missing >= 0) {
        $("paper-msg").textContent = "Choose Got it or Not got it for every mark first.";
        $("paper-msg").hidden = false;
        app.querySelector('input[name="m' + missing + '"]').focus();
        return;
      }
      const points = q.markPoints.map((m) => ({ id: m.id, awarded: item.choices[m.id], how: "self" }));
      item.total = points.reduce((s, p) => s + p.awarded, 0);
      item.submitted = true;
      if (item.recordable) {
        item.recordId = record({ questionId: q.id, rung: 5, set: X.PAPER_SET, at: item.finishedAt, total: item.total, autoTotal: 0, max: q.marks, points, help: false, notes: [], pasteFlag: false,
          seconds: Math.round((Date.parse(item.finishedAt) - viewStarted) / 1000) }).id;
      }
      if (set.questions.every((id) => (set.items[id] || {}).submitted)) set.done = true;
      persist();
      route();
      const h = $("paper-total");
      if (h) h.focus();
    });
  }
  function showPaperResult(q, set, n, item, head) {
    const lost = q.markPoints.filter((m) => item.choices[m.id] === 0);
    setView(head + '<h3 id="paper-total" tabindex="-1">Your mark: ' + item.total + " of " + q.marks + "</h3>" +
      (lost.length ? '<ul class="em-points">' + lost.map((m) => "<li>" + markIcon(false) + '<span class="visually-hidden">missed: </span><strong>' + esc(m.text) + '</strong><p class="em-feedback">' + esc(m.feedback) + "</p></li>").join("") + "</ul>"
        : "<p>You gave yourself every mark.</p>") +
      '<p class="small">' + (item.recordable ? "Saved as paper practice, marked by you." : "Not recorded: you had already seen this model answer.") + "</p>" +
      '<p class="em-after"><a class="em-continue" href="' + (n < set.questions.length ? "#paper/" + (n + 1) : "#paper") + '">Another question</a> <a href="#home">Back to Exam Mode</a></p>', q.title);
  }

  // ---------- "Something wrong with this question?" (backend mode) ----------
  // On every question page and result, below it: setView adds it while reportCtx is set ({ q, rung, step(), attemptId() }).
  // It sends which question and which attempt, a type and a note. Never the student's code, and no mark changes.
  let reportCtx = null;
  const reportHtml = () => '<div class="em-report em-noprint"><p><button type="button" class="em-report-link" id="report-link" aria-expanded="false" aria-controls="report-form">Something wrong with this question?</button></p>' +
    '<form id="report-form" novalidate hidden><fieldset><legend>What is wrong?</legend>' + X.REPORT_KINDS.map(([v, label]) => '<label class="em-check"><input type="radio" name="report-kind" value="' + v + '"> ' + esc(label) + "</label>").join("") + "</fieldset>" +
    '<p><label for="report-note">Note (optional, up to ' + X.REPORT_NOTE_MAX + ' characters)</label><textarea id="report-note" rows="3" maxlength="' + X.REPORT_NOTE_MAX + '"></textarea></p>' +
    '<p class="small">This does not change your mark. Your teacher will read it.</p>' +
    '<p><button type="submit" class="secondary">Send</button></p></form><p id="report-msg" role="status"></p></div>';
  // The latest attempt this time through the question, if there is one.
  function reportAttemptId(ctx, step) {
    if (ctx.attemptId) return ctx.attemptId() || null;
    const mine = saved.attempts.filter((a) => a.questionId === ctx.q.id && a.rung === ctx.rung && !X.isPaper(a) && (step == null || a.step === step) &&
      a.visit && a.visit === thisVisit[ctx.q.id]);
    return mine.length ? mine[mine.length - 1].id : null;
  }
  app.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#report-link");
    if (!b) return;
    const form = $("report-form");
    form.hidden = !form.hidden;
    b.setAttribute("aria-expanded", String(!form.hidden));
    $("report-msg").textContent = "";
  });
  app.addEventListener("submit", async (e) => {
    if (e.target.id !== "report-form") return;
    e.preventDefault();
    const form = e.target, msg = $("report-msg"), ctx = reportCtx;
    const kind = (form.querySelector('input[name="report-kind"]:checked') || {}).value;
    if (!kind) { msg.textContent = "Choose what is wrong first."; return; }
    const step = ctx.step();
    const send = form.querySelector('button[type="submit"]');
    send.disabled = true;
    msg.textContent = "Sending…";
    const r = await BE.reportProblem({ question_id: ctx.q.id, rung: ctx.rung, step, version: ctx.q.variant || null, attempt_id: reportAttemptId(ctx, step), kind,
      note: $("report-note").value.slice(0, X.REPORT_NOTE_MAX) });
    send.disabled = false;
    const ok = r.status === 200 && r.body && r.body.ok;
    msg.textContent = ok ? "Sent. Your teacher will read it."
      : r.status === 200 && r.body && r.body.message ? r.body.message
        : r.status === 401 ? "You've been signed out, so this wasn't sent. Sign in again, then try once more."
          : r.status === 400 ? "Reporting a problem isn't ready on this site yet. Tell your teacher instead."
            : "This didn't send. Check your connection and try again.";
    if (ok) { form.reset(); form.hidden = true; const b = $("report-link"); if (b) { b.setAttribute("aria-expanded", "false"); b.focus(); } }
  });
  function showMixed(which) {
    const set = saved.mixed;
    if (!set || !set.questions || !set.questions.length) { showMixedSetup(); return; }
    if (which === "end") { showMixedEnd(set); return; }
    const n = Math.max(1, Math.min(set.questions.length, Number(which)));
    const q = questionById(set.questions[n - 1]);
    if (!q) { showMixedEnd(set); return; }
    set.reached = Math.max(set.reached || 1, n);
    persist();
    pack = packOf(q.id);
    mixedCtx = { set, n };
    showQuestion(q);
  }
  // The end: the set's score (each question's first try in it) and the blocks each question used.
  function showMixedEnd(set) {
    set.done = true;
    persist();
    const s = X.mixedScore(saved.attempts, set.id);
    const firstIn = (qid) => saved.attempts.filter((r) => r.recorded !== false && X.isMixed(r) && r.setId === set.id && r.questionId === qid).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];
    setView("<h2>Mixed set: your score</h2>" + (s.answered ? '<p class="em-mixed-score"><strong>' + s.total + " out of " + s.max + "</strong> (" + Math.round((100 * s.total) / s.max) + "%), first tries only.</p>" : "<p>You didn't answer any of this set's questions.</p>") +
      '<div class="table-wrap"><table class="em-scores"><caption class="visually-hidden">Each question in the set</caption><thead><tr><th scope="col">Question</th><th scope="col">First try</th><th scope="col">Building blocks it used</th></tr></thead><tbody>' +
      set.questions.map((qid) => {
        const q = questionById(qid), p = packOf(qid), r = firstIn(qid);
        return '<tr><th scope="row">' + esc(q ? q.title : qid) + "</th><td>" + (r ? (r.pasteFlag ? PASTE_FLAGGED : r.total + "/" + r.max) : "Not answered") + "</td><td>" +
          (p ? p.blocks.map((b) => esc(blockTitle(b))).join(", ") : "") + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<p><a class="em-continue" href="#mixed">Start another set</a> <a href="#home">Back to the exam sets</a></p>', "Mixed set score");
  }

  // My exam scores: each question's first-attempt score and best score. A paste-flagged answer counts towards no score
  // (EM3, decisions 16 and 26): it still shows, labelled "Paste flagged", as on the rest of the site.
  const PASTE_FLAGGED = '<span class="flag flag-alert">Paste flagged</span>';
  function showScores() {
    const rows = X.scoreSummary(saved.attempts);
    const title = (id) => { const q = questionById(id); return q ? q.title : id; };
    const helps = saved.help.length;
    const score = (s) => (s ? s.total + "/" + s.max : "–");
    setView("<h2>My exam scores</h2>" + (rows.length ? '<div class="table-wrap"><table class="em-scores"><caption class="visually-hidden">First-attempt and best scores</caption>' +
      '<thead><tr><th scope="col">Question</th><th scope="col">Exam level</th><th scope="col">First attempt</th><th scope="col">Best</th><th scope="col">Attempts</th></tr></thead><tbody>' +
      rows.map((r) => '<tr><th scope="row">' + esc(title(r.questionId)) + (r.pasteFlagged ? " " + PASTE_FLAGGED : "") + "</th><td>" + r.rung + " " + esc(packOf(r.questionId) ? X.rungName(packOf(r.questionId), r.rung) : X.RUNG_NAMES[r.rung]) +
        "</td><td>" + score(r.first) + "</td><td>" + score(r.best) + "</td><td>" + r.attempts + "</td></tr>").join("") +
      "</tbody></table></div>" + (rows.some((r) => r.pasteFlagged) ? '<p class="small">A paste-flagged answer doesn\'t count towards any score.</p>' : "")
      : "<p>No scores yet. Start with <a href=\"#pack/" + esc(pack.id) + "\">exam set " + esc(pack.id) + "</a>.</p>") +
      '<p class="small">"Say it simply" used ' + helps + " time" + (helps === 1 ? "" : "s") + ". " +
      (BE ? "Your Exam Mode work is saved to your class on the school's server, so you see the same scores on any computer. Your teacher can see it."
        : "Your Exam Mode work is saved in this browser only. Nothing is sent anywhere.") + "</p>", "My exam scores");
  }

  // ---------- The Exam leaderboard (EM3; backend mode) ----------
  // Two boards for the class, worked out on the server with exam.js's rule (first attempts only, auto-marked points only,
  // "Say it simply" at 50%, paste flags left out, at least 5 questions): Average % correct and Most improved.
  function boardTable(rows, label, scoreText) {
    if (!rows.length) return '<p class="small">No one has answered ' + X.BOARD_MIN_QUESTIONS + " questions here yet.</p>";
    return '<table class="board-table" aria-label="' + esc(label) + '"><thead><tr><th scope="col" class="num">Place</th><th scope="col">Nickname</th><th scope="col" class="num">' +
      esc(label) + "</th></tr></thead><tbody>" + rows.map((r) => "<tr" + (r.me ? ' class="board-me"' : "") + '><td class="num">' + r.place + "</td><td>" + esc(r.nickname) +
        (r.me ? ' <span class="small">(you)</span>' : "") + '</td><td class="num">' + esc(scoreText(r.score)) + "</td></tr>").join("") + "</tbody></table>";
  }
  async function showLeaderboard() {
    setView('<h2>Exam leaderboard</h2><p class="small">Your class, by nickname. It counts the first try at each question and exam level, the marks given automatically, and ' +
      '"Say it simply" at half marks. Paste-flagged answers don\'t count. You appear once you have answered ' + X.BOARD_MIN_QUESTIONS + " questions.</p>" +
      '<div id="exam-boards" aria-live="polite"><p class="small">Loading…</p></div>', "Exam leaderboard");
    const box = $("exam-boards");
    if (!BE) { box.innerHTML = '<p class="small">The Exam leaderboard needs your class\'s server, so it isn\'t available in this browser.</p>'; return; }
    const r = await BE.examLeaderboard();
    if (r.status !== 200) {
      box.innerHTML = '<p class="problem">' + esc(r.status === 400 ? "The Exam leaderboard needs the newest version of the server. It will show once it has been updated." : (r.body && r.body.error) || "Couldn't load the leaderboard. Please try again.") + "</p>";
      return;
    }
    box.innerHTML = "<h3>Average % correct</h3>" + boardTable(r.body.average || [], "Average % correct", (n) => n + "%") +
      '<h3>Most improved</h3><p class="small">This week\'s average % minus last week\'s (' + X.BOARD_MIN_QUESTIONS + " questions or more in each).</p>" +
      boardTable(r.body.improved || [], "Most improved", X.improvedText);
  }

  // ---------- An assignment's Exam Mode questions (EM3, EM3b) ----------
  // #asg/<id>/<question>: one of the assignment's Exam Mode questions, opening at its rung. Its tries are saved with the
  // assignment's id. It works even when the class has Exam Mode switched off: the teacher chose it. The assignment
  // itself (every item, done or not, and completion) is its page, practice.html?assignment=<id>: #asg/<id> on its own,
  // or a question that isn't in it, goes there.
  function showAssignment(aid, qid) {
    const a = (Store.assignments(student.id) || []).find((x) => x.id === aid);
    const items = a ? X.assignableQuestions(data.packs).filter((x) => a.task_ids.includes(x.id)) : [];
    if (!a || !items.length) {
      setView('<h2>Assignment</h2><p>This assignment isn\'t open for your class, or has no Exam Mode questions.</p><p><a href="app.html">← Back to your units</a></p>', "Assignment");
      return;
    }
    const item = qid ? items.find((x) => x.id === qid) : null;
    if (!item) { location.replace(assignmentHref(aid)); return; }
    asgCtx = { id: aid, title: a.title };
    const q = questionById(item.id);
    pack = packOf(q.id);
    if (item.rung === 5) showQuestion(q);
    else showRung(q);
    app.insertAdjacentHTML("afterbegin", '<p class="small em-asg-note">Assignment: <a href="' + esc(assignmentHref(aid)) + '">' + esc(a.title) + "</a></p>");
  }

  // ---------- Start ----------
  fetch(X.DATA_URL, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error("exam-mode.json"); return r.json(); }).then((j) => {
    data = j;
    for (const b of data.blocks) blockById[b.id] = b;
    pack = visiblePacks()[0] || null;
    if (preview && !pack) { app.innerHTML = '<p class="problem">There\'s no exam set called ' + esc(previewId) + " to preview.</p>"; return; }
    if (preview) { window.addEventListener("hashchange", route); route(); return; } // a preview reads nothing from the server and saves nothing
    return syncWithServer().catch(() => { /* the page still opens with this browser's records */ }).then(() => {
      window.addEventListener("hashchange", route);
      route();
    });
  }).catch(() => {
    app.innerHTML = '<p class="problem">Couldn\'t load Exam Mode. Open this site through a local web server (see README.md) rather than double-clicking the file.</p>';
  });
});
