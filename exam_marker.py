# Exam Mode marker (reference version written while planning prompt EM1; integrated in EM1: _prepare and
# _runs_with_int_fallback split out of mark_answer unchanged, check_step for rung 4 and run_tests for the gate added).
# EM1b (decision 21): spare_unused can be judged on structure (follow-through when the loop's stop test is wrong), and a
# mark point can name mistakes ("misconceptions") that get their own feedback line.
# EM4 (decision 32): general rules for the block packs, not one-off fixes:
#   - given code: a question (or one test) can have `given` Python that runs before the answer (arrays, variables, a
#     function), and a test can replace it, so a hard-coded answer fails;
#   - function tests: a test can `call` a named function with arguments and check what it returns (expectReturn), with
#     no input; only the answer's definitions and imports run first. Rules for the header, the parameter not overwritten
#     by input(), return (not print) and a given function called, not redefined;
#   - text outputs: expectText (contains, ignoring case), expectNotText, expectOutput (the whole output); a value printed
#     outside the quotes; a variable's value after the run (expectVars);
#   - a named identifier used (renaming it loses the mark);
#   - two conditions (B3): `x >= 1 and <= 10` (the variable missing on one side: repaired so the rest can be marked, and
#     named, never a generic penalty) and `x == "a" or "b"` (a constant on its own in a condition: always true); `=>` and
#     `=<` are repaired as syntax slips (penalised once, as before);
#   - files (B15): a test can create files before the run (files) and check them after (expectFiles); each run starts in
#     its own empty folder (harness.py), so every test starts with clean files;
#   - random (B17): a test can give random.randint / choice / random a fixed sequence (random), and a rule checks the
#     call is inside a loop; an off-by-one range can be accepted (randint_range with a tolerance);
#   - loop count tolerance (repeat_count), a check of several rules at once (all), groups of tests that must give the same
#     output as each other and a different one from the other group (groups: inclusive boundaries, which branch runs),
#     and any check can name mistakes that lose it (failIf) or a rule to judge it on when following through (structure).
# Marks a student's Python answer against one question from exam-mode.json, one mark point at a time.
# Runs in local Python next to harness.py (import harness) and in Pyodide too (worker.js loads it after harness.py).
#
# mark_answer_json(code, question_json) -> JSON string:
#   {"points":[{"id","awarded":1|0|None,"status":"auto"|"unsure","reason","feedback"}],"total","max","notes":[...]}

import ast
import copy
import json
import re

try:
    import harness  # local Python (tests); in Pyodide harness.py is already loaded into the same namespace
    _run_limited = harness.run_code_limited
except ImportError:  # pragma: no cover
    _run_limited = globals().get("run_code_limited")

MAX_LINES = 2000
_NUM = re.compile(r"-?\d+(?:\.\d+)?")
_DUMP = "\x1eEXAM "  # the start of a line the marker's own code prints (a return value, a variable, a file): never shown

# Prepended in "int mode": input() hands back a number for numeric text, as if the student had cast it.
_INT_PRELUDE = (
    "_exam_input = input\n"
    "def input(prompt=''):\n"
    "    v = _exam_input(prompt)\n"
    "    try:\n"
    "        return int(v)\n"
    "    except ValueError:\n"
    "        try:\n"
    "            return float(v)\n"
    "        except ValueError:\n"
    "            return v\n"
)

# Before the answer: the marker's own print (so an answer that changes print can't hide a result) and the dump helper.
_DUMP_PRELUDE = (
    "import json as __exam_json\n"
    "__exam_print = print\n"
    "def __exam_dump(tag, value):\n"
    "    try:\n"
    "        text = __exam_json.dumps(value)\n"
    "    except Exception:\n"
    "        text = __exam_json.dumps(repr(value))\n"
    "    __exam_print('\\x1eEXAM ' + tag + ' ' + text)\n"
)


# ---------- Repairs for small slips (penalised once) ----------

_BLOCK_START = re.compile(r"^(\s*)(if|elif|else|while|for|def)\b(.*?)\s*$")


def _repair_syntax(src):
    """Add a missing ':', turn => and =< into >= and <=, and '=' into '==' in if/elif/while conditions.
    Returns (new_src, changed)."""
    out, changed = [], False
    for line in src.split("\n"):
        m = _BLOCK_START.match(line)
        if m and not line.rstrip().endswith(":") and not line.strip().startswith("#"):
            line = line.rstrip() + ":"
            changed = True
        m2 = re.match(r"^(\s*)(if|elif|while)\b(.*):\s*$", line)
        if m2:
            cond = m2.group(3)
            fixed = cond.replace("=>", ">=").replace("=<", "<=")
            fixed = re.sub(r"(?<![=!<>])=(?!=)", "==", fixed)
            if fixed != cond:
                line = m2.group(1) + m2.group(2) + fixed + ":"
                changed = True
        out.append(line)
    return "\n".join(out), changed


# `x >= 1 and <= 10`: the variable is missing after and/or (B3, ER 2024 and 2025). Python can't read it, so the
# variable of the comparison before is put back in; the mark point that needs it names the mistake (failIf
# "missing-variable"), so it loses that one mark and nothing else.
_CMP = r"(?:==|!=|<=|>=|=>|=<|<|>)"
_LEFT = re.compile(r"([A-Za-z_]\w*(?:\[[^\]]*\])*)\s*" + _CMP)
_MISSING = re.compile(r"\b(and|or)(\s+)(" + _CMP + r")")


def _repair_missing_variable(src):
    out, changed = [], False
    for line in src.split("\n"):
        m = re.match(r"^(\s*(?:if|elif|while)\s+)(.*)$", line)
        if m:
            cond = m.group(2)

            def put_back(mm, cond=cond):
                lefts = _LEFT.findall(cond[:mm.start()])
                return mm.group(1) + mm.group(2) + (lefts[-1] + " " if lefts else "") + mm.group(3)
            fixed = _MISSING.sub(put_back, cond)
            if fixed != cond:
                line = m.group(1) + fixed
                changed = True
        out.append(line)
    return "\n".join(out), changed


class _QuoteFixer(ast.NodeTransformer):
    def __init__(self, words, assigned):
        self.words, self.assigned, self.fixed = words, assigned, False

    def visit_Name(self, node):
        if isinstance(node.ctx, ast.Load) and node.id in self.words and node.id not in self.assigned:
            self.fixed = True
            return ast.copy_location(ast.Constant(node.id), node)
        return node


def _assigned_names(tree):
    names = set()
    for n in ast.walk(tree):
        if isinstance(n, (ast.Assign, ast.AugAssign, ast.AnnAssign)):
            targets = n.targets if isinstance(n, ast.Assign) else [n.target]
            for t in targets:
                for x in ast.walk(t):
                    if isinstance(x, ast.Name):
                        names.add(x.id)
        elif isinstance(n, (ast.For,)):
            for x in ast.walk(n.target):
                if isinstance(x, ast.Name):
                    names.add(x.id)
        elif isinstance(n, (ast.FunctionDef,)):
            names.add(n.name)
            names.update(a.arg for a in n.args.args)
    return names


# ---------- Code facts ----------

def _is_input_call(n):
    return isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "input"


def _contains_input(node):
    return any(_is_input_call(x) for x in ast.walk(node))


def _input_vars(tree):
    names = []
    for n in ast.walk(tree):
        if isinstance(n, ast.Assign) and _contains_input(n.value):
            for t in n.targets:
                if isinstance(t, ast.Name):
                    names.append(t.id)
    return names


def _loops(tree):
    return [n for n in ast.walk(tree) if isinstance(n, (ast.While, ast.For))]


def _accumulated(stmts_root):
    """Names updated from themselves (x = x + ..., x += ...) anywhere under stmts_root."""
    names = set()
    for n in ast.walk(stmts_root):
        if isinstance(n, ast.AugAssign) and isinstance(n.target, ast.Name):
            names.add(n.target.id)
        elif isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name):
            t = n.targets[0].id
            if isinstance(n.value, ast.BinOp) and any(isinstance(x, ast.Name) and x.id == t for x in ast.walk(n.value)):
                names.add(t)
    return names


def _reset_in(loop, name):
    for n in ast.walk(loop):
        if isinstance(n, ast.Assign) and isinstance(n.value, ast.Constant) and \
                any(isinstance(t, ast.Name) and t.id == name for t in n.targets):
            return True
    return False


def _print_after_loop(tree):
    """A top-level print(...) that uses a variable, placed after the last top-level loop."""
    body = tree.body
    last_loop = max((i for i, s in enumerate(body) if isinstance(s, (ast.While, ast.For))), default=None)
    if last_loop is None:
        return False
    for s in body[last_loop + 1:]:
        for n in ast.walk(s):
            if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "print" and \
                    any(isinstance(x, ast.Name) for a in n.args for x in ast.walk(a)):
                return True
    return False


def _names_in(node):
    return {x.id for x in ast.walk(node) if isinstance(x, ast.Name)}


def _assigns_from_input(stmt, names):
    return isinstance(stmt, ast.Assign) and _contains_input(stmt.value) and \
        any(isinstance(t, ast.Name) and t.id in names for t in stmt.targets)


def _has_break(node):
    return any(isinstance(x, ast.Break) for x in ast.walk(node))


def _asks_only_after_check(tree):
    """Judged on structure (added in EM1b, decision 21): when the loop's stop test is wrong, does the loop still only ask
    its other inputs (e.g. the score) after the stop value has been checked? The value the loop stops on (e.g. the team
    name) is read before the loop and again at the end of it, or read and then checked by an if with a break; asking for
    it and then straight away for the score, unchecked, is the mistake (B2)."""
    ivars = set(_input_vars(tree))
    for loop in (n for n in ast.walk(tree) if isinstance(n, ast.While)):
        stop = _names_in(loop.test) & ivars
        if not stop:  # while True: the stop value is the one an if ... break tests
            for s in loop.body:
                if isinstance(s, ast.If) and _has_break(s):
                    stop |= _names_in(s.test) & ivars
        if not stop:
            continue
        unchecked, other_inputs, ok = False, 0, True
        for s in loop.body:
            if _assigns_from_input(s, stop):
                unchecked = True
            elif isinstance(s, ast.If) and _names_in(s.test) & stop:
                if _has_break(s):
                    unchecked = False
                elif _contains_input(s):
                    other_inputs += 1  # inside an if on the stop value: only asked when it isn't the stop value
            elif _contains_input(s):
                other_inputs += 1
                if unchecked:
                    ok = False
        if ok and other_inputs:
            return True
    return False


def _is_constant(node):
    """A literal such as "stop", 0 or -1 (-1 is a minus sign applied to 1)."""
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.USub, ast.UAdd)):
        node = node.operand
    return isinstance(node, ast.Constant)


def _tests_of_conditions(tree):
    """The tests of every if, elif and while (and conditional expression)."""
    return [n.test for n in ast.walk(tree) if isinstance(n, (ast.If, ast.While, ast.IfExp))]


def _always_true_or(ctx):
    """A loop or if test such as x != "" or x != "stop": always true, since x can't equal both (EM1b, decision 21)."""
    tree = ctx["tree"]
    for n in ast.walk(tree):
        if not (isinstance(n, (ast.While, ast.If)) and isinstance(n.test, ast.BoolOp) and isinstance(n.test.op, ast.Or)):
            continue
        seen = {}
        for v in n.test.values:
            if isinstance(v, ast.Compare) and len(v.ops) == 1 and isinstance(v.ops[0], ast.NotEq):
                a, b = v.left, v.comparators[0]
                if isinstance(b, ast.Name):
                    a, b = b, a
                if isinstance(a, ast.Name) and _is_constant(b):
                    seen.setdefault(a.id, set()).add(ast.dump(b))
        if any(len(vals) >= 2 for vals in seen.values()):
            return True
    return False


def _or_constant(ctx):
    """day == "Sat" or "Sun" (EM4, B3): a value on its own in an and/or counts as true, so the test is always true (or,
    with and, the same as its other part). Python can read it, so it is found in the code, not by a repair."""
    for test in _tests_of_conditions(ctx["tree"]):
        for b in (x for x in ast.walk(test) if isinstance(x, ast.BoolOp)):
            if any(isinstance(v, ast.Constant) and not isinstance(v.value, bool) and v.value is not None for v in b.values) and \
                    any(isinstance(v, ast.Compare) for v in b.values):
                return True
    return False


def _missing_variable(ctx):
    """x >= 1 and <= 10 (EM4, B3): found while repairing the answer (its note), since Python can't read it."""
    return "missing-variable" in ctx.get("notes", [])


# Mistakes the marker can name. A mark point lists the ones it has a feedback line for, in "misconceptions"
# ({id: feedback}); when that point is missed and the mistake is in the answer, its line replaces the point's feedback.
# A check can also list mistakes that lose it on their own (failIf), for a mistake the tests can't see.
_MISCONCEPTIONS = {"always-true-or": _always_true_or, "or-constant": _or_constant, "missing-variable": _missing_variable}


# ---------- Running (given code, function calls, files, random, the marker's own results) ----------

def _defs_only(tree):
    """The answer's definitions, imports and plain assignments (no input, no calls): what a function test runs before it
    calls the function, so code outside the function (asking for input, say) doesn't stop the call."""
    keep = []
    for s in tree.body:
        if isinstance(s, (ast.FunctionDef, ast.ClassDef, ast.Import, ast.ImportFrom)):
            keep.append(s)
        elif isinstance(s, ast.Assign) and not any(isinstance(x, ast.Call) for x in ast.walk(s.value)):
            keep.append(s)
    return ast.unparse(ast.Module(body=keep, type_ignores=[]))


def _program(src, question, test, tree):
    """The program one test runs: the marker's helpers, the test's files and random numbers, the given code (the test's
    own, if it has one), the answer (or only its definitions, for a function call), then what the test reads back."""
    parts = [_DUMP_PRELUDE]
    if test.get("files"):
        parts.append("for __exam_n, __exam_c in " + repr(dict(test["files"])) + ".items():\n"
                     "    with open(__exam_n, 'w') as __exam_f:\n"
                     "        __exam_f.write(__exam_c)\n")
    if test.get("random"):
        seqs = {k: list(v) for k, v in test["random"].items()}
        parts.append("import random as __exam_random\n__exam_seq = " + repr(seqs) + "\n"
                     "def __exam_take(name):\n"
                     "    if not __exam_seq[name]:\n"
                     "        raise RuntimeError('the test ran out of random numbers')\n"
                     "    return __exam_seq[name].pop(0)\n")
        for name in seqs:
            parts.append("__exam_random." + name + " = lambda *a, **k: __exam_take(" + repr(name) + ")\n")
    given = test["given"] if "given" in test else question.get("given")
    if given:
        parts.append(given.rstrip("\n") + "\n")
    call = test.get("call")
    offset = "".join(parts).count("\n")  # the lines before the answer, so an error's line can be found in the answer
    parts.append((_defs_only(tree) if call and tree is not None else src).rstrip("\n") + "\n")
    if call:
        args = ", ".join(repr(a) for a in call.get("args", []))
        parts.append("__exam_dump('ret', " + call["name"] + "(" + args + "))\n")
    for name in (test.get("expectVars") or {}):
        parts.append("if " + repr(name) + " in globals():\n    __exam_dump(" + repr("var:" + name) + ", globals()[" + repr(name) + "])\n")
    for fname in (test.get("expectFiles") or {}):
        parts.append("try:\n    with open(" + repr(fname) + ") as __exam_f:\n        __exam_dump(" + repr("file:" + fname) +
                     ", __exam_f.read())\nexcept OSError:\n    pass\n")
    return "".join(parts), offset


def _split_dump(output):
    """The program's own output, and what the marker's lines read back ({tag: value})."""
    dump, text = {}, output or ""
    while _DUMP in text:
        i = text.index(_DUMP)
        j = text.find("\n", i)
        line = text[i + len(_DUMP):(j if j >= 0 else len(text))]
        text = text[:i] + (text[j + 1:] if j >= 0 else "")
        tag, _, value = line.partition(" ")
        try:
            dump[tag] = json.loads(value)
        except ValueError:
            dump[tag] = value
    return text, dump


def _run_one(src, question, test, tree, int_mode=False):
    body, offset = _program(src, question, test, tree)
    prog = (_INT_PRELUDE if int_mode else "") + body
    inputs = list(test.get("inputs", [])) + list(test.get("spare", []))
    r = _run_limited(prog, inputs, MAX_LINES)
    r["output"], r["dump"] = _split_dump(r.get("output"))
    r["offset"] = offset + (_INT_PRELUDE.count("\n") if int_mode else 0)
    return r


def _run_all(src, question, tree=None, int_mode=False):
    if tree is None:
        try:
            tree = ast.parse(src)
        except SyntaxError:
            tree = None
    runs = {}
    for t in question.get("tests", []):
        runs[t["id"]] = (_run_one(src, question, t, tree, int_mode), len(t.get("spare", [])))
    return runs


# ---------- Rules ----------

def _numbers(text):
    out = []
    for x in _NUM.findall(text or ""):
        try:
            out.append(float(x))
        except ValueError:
            pass
    return out


def _norm(s):
    return re.sub(r"\s+", " ", str(s if s is not None else "")).strip().lower()


def _same_value(a, b):
    num = (int, float)
    if isinstance(a, num) and isinstance(b, num) and not isinstance(a, bool) and not isinstance(b, bool):
        return abs(float(a) - float(b)) < 1e-6
    return a == b


def _norm_file(s):
    lines = [x.rstrip() for x in str(s).replace("\r\n", "\n").split("\n")]
    while lines and not lines[-1]:
        lines.pop()
    return lines


_LOOSE_ERRORS = ("NoMoreInput", "Timeout")  # a loop that doesn't stop: what it printed still counts for text checks


def _text_ok(test, r):
    """The test's text expectations: expectText (each contained, ignoring case and spacing), expectNotText (none),
    expectOutput (the whole output, line by line, ignoring case and spacing). True when it has none."""
    out = _norm(r["output"])
    if any(_norm(x) not in out for x in test.get("expectText", [])):
        return False
    if any(_norm(x) in out for x in test.get("expectNotText", [])):
        return False
    if "expectOutput" in test:
        want = [_norm(x) for x in str(test["expectOutput"]).split("\n") if x.strip()]
        got = [_norm(x) for x in (r["output"] or "").split("\n") if x.strip()]
        if want != got:
            return False
    return True


def _test_ok(test, r, spare):
    """Everything a test expects: no error, the spare inputs unused, its numbers, text, return value, variables and files."""
    if r["error"]:
        return False
    if test.get("spare") is not None and r["inputsLeft"] != spare:
        return False
    nums = _numbers(r["output"])
    if any(float(e) not in nums for e in test.get("expectNumbers", [])):
        return False
    if not _text_ok(test, r):
        return False
    if "expectReturn" in test and ("ret" not in r["dump"] or not _same_value(r["dump"]["ret"], test["expectReturn"])):
        return False
    for k, v in (test.get("expectVars") or {}).items():
        if "var:" + k not in r["dump"] or not _same_value(r["dump"]["var:" + k], v):
            return False
    for k, v in (test.get("expectFiles") or {}).items():
        if "file:" + k not in r["dump"] or _norm_file(r["dump"]["file:" + k]) != _norm_file(v):
            return False
    return True


def _calls_named(tree, name):
    return [n for n in ast.walk(tree) if isinstance(n, ast.Call) and
            ((isinstance(n.func, ast.Name) and n.func.id == name) or (isinstance(n.func, ast.Attribute) and n.func.attr == name))]


def _function(tree, name):
    return next((n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef) and n.name == name), None)


def _print_calls(tree):
    return [n for n in ast.walk(tree) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "print"]


def _texts_in_prints(tree):
    return [_norm(c.value) for p in _print_calls(tree) for a in p.args for c in ast.walk(a)
            if isinstance(c, ast.Constant) and isinstance(c.value, str)]


def _inside_loop(tree, node):
    for loop in _loops(tree):
        for s in loop.body:
            if any(x is node for x in ast.walk(s)):
                return True
    return False


def _is_sub_update(n, name=None):
    if isinstance(n, ast.AugAssign) and isinstance(n.op, ast.Sub) and isinstance(n.target, ast.Name):
        return name is None or n.target.id == name
    if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name) and \
            isinstance(n.value, ast.BinOp) and isinstance(n.value.op, ast.Sub) and \
            isinstance(n.value.left, ast.Name) and n.value.left.id == n.targets[0].id:
        return name is None or n.targets[0].id == name
    return False


def _rule(rule, chk, ctx):
    tree = ctx["tree"]
    runs = ctx["runs"]
    tests = chk.get("tests", [])
    # Following through on a missed point: judge this one on the code's structure instead, where the check says how.
    if ctx.get("structure_only") and chk.get("structure"):
        return _check(chk["structure"], dict(ctx, structure_only=False))
    if rule == "all":
        return all(_check(c, ctx) for c in chk["checks"])
    if rule == "input_stored":
        names = _input_vars(tree)
        if chk.get("names"):
            return all(n in names for n in chk["names"])
        n = len(set(names)) if chk.get("distinctVars") else len(names)
        return n >= chk.get("min", 1)
    if rule == "accumulates":
        return bool(_accumulated(tree))
    if rule == "accumulates_in_loop":
        good = set()
        for loop in _loops(tree):
            for name in _accumulated(loop):
                if chk.get("noResetInLoop") and _reset_in(loop, name):
                    continue
                good.add(name)
        return len(good) >= chk.get("atLeast", 1)
    if rule == "if_tests_input_var":
        ivars = set(_input_vars(tree))
        for n in ast.walk(tree):
            if isinstance(n, ast.If):
                for c in ast.walk(n.test):
                    if isinstance(c, ast.Compare) and any(isinstance(x, ast.Name) and x.id in ivars for x in ast.walk(c)):
                        return True
        return False
    if rule == "loop_contains_input_and_work":
        for loop in _loops(tree):
            if _contains_input(loop) and len(loop.body) >= 2:
                return True
        return False
    if rule == "finishes_on_stop":
        for t in tests:
            r, spare = runs[t]
            if r["error"] or r["inputsLeft"] > spare:
                return False
            if chk.get("spareUnused") and r["inputsLeft"] != spare:
                return False
        return True
    if rule == "spare_unused":
        if ctx.get("structure_only"):
            return _asks_only_after_check(tree)
        return all(runs[t][0]["inputsLeft"] == runs[t][1] for t in tests)
    if rule == "prints_number":
        return all(float(chk["value"]) in _numbers(runs[t][0]["output"]) for t in tests)
    if rule == "prints_expected_once_after_loop":
        if not _print_after_loop(tree):
            return False
        if ctx.get("structure_only"):
            return True
        for t in tests:
            nums = _numbers(runs[t][0]["output"])
            for e in ctx["test_by_id"][t].get("expectNumbers", []):
                if nums.count(float(e)) != 1:
                    return False
        return True
    # ----- EM4 -----
    if rule == "passes_tests":
        return all(_test_ok(ctx["test_by_id"][t], runs[t][0], runs[t][1]) for t in tests)
    if rule == "prints_text":
        if ctx.get("structure_only"):  # follow-through: each expected text is in a print somewhere
            shown = _texts_in_prints(tree)
            return all(any(_norm(x) in s for s in shown) for t in tests for x in ctx["test_by_id"][t].get("expectText", []))
        for t in tests:
            r = runs[t][0]
            if (r["error"] and r["error"]["type"] not in _LOOSE_ERRORS) or not _text_ok(ctx["test_by_id"][t], r):
                return False
        return True
    if rule == "prints_expected":
        if ctx.get("structure_only"):  # follow-through: a value updated in a loop is printed in that loop
            for loop in _loops(tree):
                upd = _accumulated(loop)
                if any(_names_in(p) & upd for p in _print_calls(loop)):
                    return True
            return False
        for t in tests:
            r = runs[t][0]
            if r["error"] and r["error"]["type"] not in _LOOSE_ERRORS:
                return False
            nums = _numbers(r["output"])
            if any(float(e) not in nums for e in ctx["test_by_id"][t].get("expectNumbers", [])):
                return False
        return True
    if rule == "groups":
        def seen(t):
            r = runs[t][0]
            return _norm(r["output"]) + ("|" + r["error"]["type"] if r["error"] else "")
        outs = [[seen(t) for t in g] for g in chk["groups"]]
        if any(len(set(g)) != 1 for g in outs):
            return False
        firsts = [g[0] for g in outs]
        return len(set(firsts)) == len(firsts)
    if rule == "prints_value":
        name = chk["name"]
        if not any(name in _names_in(a) for p in _print_calls(tree) for a in p.args):
            return False
        return all(_text_ok(ctx["test_by_id"][t], runs[t][0]) for t in tests)
    if rule == "var_holds":
        for t in tests:
            r, want = runs[t][0], ctx["test_by_id"][t].get("expectVars") or {}
            if any("var:" + k not in r["dump"] or not _same_value(r["dump"]["var:" + k], v) for k, v in want.items()):
                return False
        return True
    if rule == "uses_name":
        name = chk["name"]
        return any((isinstance(n, ast.Name) and n.id == name) or (isinstance(n, ast.FunctionDef) and n.name == name) or
                   (isinstance(n, ast.arg) and n.arg == name) for n in ast.walk(tree))
    if rule == "compares":
        wanted = [_norm(v) for v in chk.get("values", [])]
        for test in _tests_of_conditions(tree):
            for c in (x for x in ast.walk(test) if isinstance(x, ast.Compare)):
                sides = [c.left] + list(c.comparators)
                if not any(isinstance(s, ast.Name) and s.id == chk["name"] for s in sides):
                    continue
                if not wanted or any(isinstance(s, ast.Constant) and _norm(s.value) in wanted for s in sides):
                    return True
        return False
    if rule == "defines_function":
        f = _function(tree, chk["name"])
        return f is not None and ("params" not in chk or len(f.args.args) == chk["params"])
    if rule == "param_not_input":
        f = _function(tree, chk["name"])
        if f is None:
            return False
        params = {a.arg for a in f.args.args}
        return not any(isinstance(n, ast.Assign) and _contains_input(n.value) and
                       any(isinstance(t, ast.Name) and t.id in params for t in n.targets) for n in ast.walk(f))
    if rule == "returns":
        f = _function(tree, chk["name"])
        if f is None or not any(isinstance(n, ast.Return) and n.value is not None for n in ast.walk(f)):
            return False
        for t in tests:
            r, test = runs[t][0], ctx["test_by_id"][t]
            if r["error"] or "ret" not in r["dump"] or not _same_value(r["dump"]["ret"], test.get("expectReturn")):
                return False
        return True
    if rule == "calls_given":
        return bool(_calls_named(tree, chk["name"])) and _function(tree, chk["name"]) is None
    if rule == "file_contains":
        for t in tests:
            r, want = runs[t][0], ctx["test_by_id"][t].get("expectFiles") or {}
            if r["error"]:
                return False
            if any("file:" + k not in r["dump"] or _norm_file(r["dump"]["file:" + k]) != _norm_file(v) for k, v in want.items()):
                return False
        return True
    if rule == "call_in_loop":
        return any(_inside_loop(tree, c) for c in _calls_named(tree, chk["name"]))
    if rule == "randint_range":
        tol = chk.get("tolerance", 0)
        for c in _calls_named(tree, "randint"):
            if len(c.args) == 2 and all(_is_constant(a) for a in c.args):
                lo, hi = (ast.literal_eval(a) for a in c.args)
                if abs(lo - chk["lo"]) <= tol and abs(hi - chk["hi"]) <= tol:
                    return True
        return False
    if rule == "repeat_count":
        tol = chk.get("tolerance", 0)
        for t in tests:
            r, test = runs[t][0], ctx["test_by_id"][t]
            if chk.get("by", "inputs") == "inputs":
                n = len(test.get("inputs", [])) + len(test.get("spare", [])) - r["inputsLeft"]
            else:
                lines = [x for x in (r["output"] or "").split("\n") if x.strip()]
                if chk.get("matching"):
                    lines = [x for x in lines if _norm(chk["matching"]) in _norm(x)]
                n = len(lines)
            if abs(n - chk["count"]) > tol:
                return False
        return True
    if rule == "loop_test_compares":
        for loop in (n for n in ast.walk(tree) if isinstance(n, ast.While)):
            for c in (x for x in ast.walk(loop.test) if isinstance(x, ast.Compare)):
                if any(_is_constant(s) and ast.literal_eval(s) == chk["value"] for s in [c.left] + list(c.comparators)):
                    return True
        return False
    if rule == "update_in_if":
        for n in ast.walk(tree):
            if not isinstance(n, ast.If):
                continue
            for s in n.body:
                for u in ast.walk(s):
                    if _is_sub_update(u):
                        name = u.target.id if isinstance(u, ast.AugAssign) else u.targets[0].id
                        if chk.get("noResetInLoop") and any(_reset_in(loop, name) for loop in _loops(tree)):
                            continue
                        return True
        return False
    raise ValueError("unknown rule " + rule)


def _check(chk, ctx):
    """One check: its rule, and lost on its own when the answer has a mistake the check names (failIf)."""
    if any(_MISCONCEPTIONS[m](ctx) for m in chk.get("failIf", []) if m in _MISCONCEPTIONS):
        return False
    return _rule(chk["rule"], chk, ctx)


# ---------- Marking ----------

def _prepare(code, question):
    """Parse (repairing small syntax slips once) and fix missing quotes. Returns (src, tree, notes); tree None = no parse."""
    notes = []
    src = code
    # 1. Parse, repairing small syntax slips once. A variable missing after and/or (x >= 1 and <= 10) is put back
    #    first and noted as its own mistake (the mark point that needs it says so), not as a syntax slip.
    try:
        tree = ast.parse(src)
    except SyntaxError:
        fixed, mv = _repair_missing_variable(src)
        tree = None
        if mv:
            try:
                tree = ast.parse(fixed)
                src = fixed
                notes.append("missing-variable")
            except SyntaxError:
                pass
        if tree is None:
            repaired, changed = _repair_syntax(fixed)
            try:
                tree = ast.parse(repaired)
                src = repaired
                if mv:
                    notes.append("missing-variable")
                notes.append("syntax-fixed")
            except SyntaxError:
                return src, None, ["does-not-parse"]

    # 2. Missing quotes round an expected word (NameError on yes/stop): treat it as text, penalise once. Names the given
    #    code sets up count as assigned.
    words = set(question.get("expectedWords", []))
    if words:
        assigned = _assigned_names(tree)
        if question.get("given"):
            try:
                assigned |= _assigned_names(ast.parse(question["given"]))
            except SyntaxError:
                pass
        fixer = _QuoteFixer(words, assigned)
        new_tree = fixer.visit(tree)
        if fixer.fixed:
            tree = ast.fix_missing_locations(new_tree)
            src = ast.unparse(tree)
            notes.append("quotes-fixed")
    return src, tree, notes


# Casting the input before checking for a text stop value (decision 34): books = int(input()) with while books != "done"
# makes Python stop with a ValueError when "done" is typed. The exam ignores casting (decision 3), so the answer is run
# again with the int()/float() round each input() taken off (and input() handing back numbers for numeric text, as in
# int mode); if that runs, the marks stand with the note "cast-text". If it still can't run, the points its tests decide
# are "check yourself" (note "cast-unsure"), never a lost mark.
# It is only that mistake when Python stops on the stop word the loop checks, on a line that converts that variable
# straight after it is read (x = int(input()), or n = int(x) just after x = input()): not, say, float(x) inside a loop
# whose test let the stop word in (an always-true or), which is a real mistake and loses its mark.
_CAST_FAIL = re.compile(r"(?:could not convert string to float|invalid literal for int\(\) with base \d+): '(.*)'$")


def _casts_of(node, name):
    return any(isinstance(c, ast.Call) and isinstance(c.func, ast.Name) and c.func.id in ("int", "float") and len(c.args) == 1 and
               isinstance(c.args[0], ast.Name) and c.args[0].id == name for c in ast.walk(node))


def _cast_sites(tree):
    """{line: variable} of the lines that convert what was just read: x = int(input()) / float(input()), or a statement
    straight after x = input() that converts x. And {variable: stop words a while test compares it with}."""
    sites, stops = {}, {}
    for n in ast.walk(tree):
        for field in ("body", "orelse"):
            block = getattr(n, field, None)
            if not isinstance(block, list):
                continue
            prev = None
            for s in block:
                if isinstance(s, ast.Assign) and len(s.targets) == 1 and isinstance(s.targets[0], ast.Name):
                    v = s.value
                    if isinstance(v, ast.Call) and isinstance(v.func, ast.Name) and v.func.id in ("int", "float") and len(v.args) == 1 and _is_input_call(v.args[0]):
                        sites[s.lineno] = s.targets[0].id
                if prev is not None and _casts_of(s, prev):
                    sites[s.lineno] = prev
                prev = s.targets[0].id if isinstance(s, ast.Assign) and len(s.targets) == 1 and isinstance(s.targets[0], ast.Name) and _is_input_call(s.value) else None
        if isinstance(n, ast.While):
            for c in (x for x in ast.walk(n.test) if isinstance(x, ast.Compare)):
                sides = [c.left] + list(c.comparators)
                names = [s.id for s in sides if isinstance(s, ast.Name)]
                words = [s.value for s in sides if isinstance(s, ast.Constant) and isinstance(s.value, str)]
                for nm in names:
                    stops.setdefault(nm, set()).update(words)
    return sites, stops


def _cast_failed(r, facts):
    """Python stopped converting the loop's stop word on a line that converts what was just read (see above)."""
    e = r.get("error")
    if not e or e.get("type") != "ValueError" or e.get("line") is None:
        return False
    m = _CAST_FAIL.search(e.get("message") or "")
    if not m:
        return False
    sites, stops = facts
    var = sites.get(e["line"] - r.get("offset", 0))
    return var is not None and m.group(1) in stops.get(var, set())


class _Uncast(ast.NodeTransformer):
    def __init__(self):
        self.changed = False

    def visit_Call(self, node):
        self.generic_visit(node)
        if isinstance(node.func, ast.Name) and node.func.id in ("int", "float") and len(node.args) == 1 and \
                not node.keywords and _is_input_call(node.args[0]):
            self.changed = True
            return node.args[0]
        return node


def _errors(runs):
    return sum(1 for r in runs.values() if r[0]["error"])


def _runs_with_int_fallback(src, question, notes, tree=None):
    # 3. Run every test; if missing int() is what breaks it, rerun as if input() were cast (no penalty).
    runs = _run_all(src, question, tree)
    if any(r[0]["error"] and r[0]["error"]["type"] in ("TypeError", "Timeout") for r in runs.values()):
        int_runs = _run_all(src, question, tree, int_mode=True)
        if _errors(int_runs) < _errors(runs):
            runs = int_runs
            notes.append("int")
    # 3b. A cast that breaks on a text stop value: rerun without it (decision 34). Kept when it gets past every such
    #     crash without adding an error; any crash of that kind still left makes its points "check yourself" (3c).
    if tree is None:
        return runs
    facts = _cast_sites(ast.parse(src))  # from the text that ran, so its line numbers are the run's
    crashed = lambda rs: sum(1 for r in rs.values() if _cast_failed(r[0], facts))
    if crashed(runs):
        u = _Uncast()
        t2 = u.visit(copy.deepcopy(tree))
        if u.changed:
            t2 = ast.fix_missing_locations(t2)
            usrc = ast.unparse(t2)
            uncast_runs = _run_all(usrc, question, t2, int_mode=True)
            facts2 = _cast_sites(ast.parse(usrc))
            if sum(1 for r in uncast_runs.values() if _cast_failed(r[0], facts2)) < crashed(runs) and _errors(uncast_runs) <= _errors(runs):
                runs, facts = uncast_runs, facts2
                notes.append("cast-text")
        for r in runs.values():
            r[0]["castCrash"] = _cast_failed(r[0], facts)
        if any(r[0]["castCrash"] for r in runs.values()):
            notes.append("cast-unsure")
    return runs


def _check_tests(chk):
    """Every test a check runs (its own, its groups', its sub-checks' and its structure's)."""
    out = list(chk.get("tests", [])) + [t for g in chk.get("groups", []) for t in g]
    for c in chk.get("checks", []):
        out += _check_tests(c)
    if chk.get("structure"):
        out += _check_tests(chk["structure"])
    return out


def mark_answer(code, question):
    src, tree, notes = _prepare(code, question)
    if tree is None:
        points = [{"id": m["id"], "awarded": None, "status": "unsure", "reason": "does-not-parse",
                   "feedback": m["feedback"]} for m in question["markPoints"]]
        return {"points": points, "total": 0, "max": question["marks"], "notes": ["does-not-parse"]}

    runs = _runs_with_int_fallback(src, question, notes, tree)

    ctx = {"tree": tree, "runs": runs, "test_by_id": {t["id"]: t for t in question.get("tests", [])}, "notes": notes, "code": code}
    results = {}
    points = []
    for m in question["markPoints"]:
        chk = m["check"]
        dep = m.get("dependsOn")
        if dep and results.get(dep) == 0:
            ok, reason = False, "depends-on-" + dep
        else:
            ft = [p for p in m.get("followThroughOn", []) if results.get(p) == 0]
            ctx["structure_only"] = bool(ft)
            ok = _check(chk, ctx)
            reason = chk["rule"] + ("-follow-through" if ft else "")
        results[m["id"]] = 1 if ok else 0
        points.append({"id": m["id"], "awarded": results[m["id"]], "status": "auto", "reason": reason,
                       "feedback": m["feedback"]})

    # 3c. A cast on a text stop value that the rerun couldn't get past: a point lost on a test that crashed that way is
    #     "check yourself", not a lost mark (decision 34).
    if "cast-unsure" in notes:
        crashed = {t for t, r in runs.items() if r[0].get("castCrash")}
        for p, m in zip(points, question["markPoints"]):
            if p["awarded"] == 0 and crashed & set(_check_tests(m["check"])):
                p.update({"awarded": None, "status": "unsure", "reason": "cast-unsure"})

    # 4. Penalise a repaired slip once, on the question's chosen mark point.
    if ("quotes-fixed" in notes or "syntax-fixed" in notes) and question.get("penaliseOnceOn"):
        for p in points:
            if p["id"] == question["penaliseOnceOn"] and p["awarded"] == 1:
                p["awarded"] = 0
                p["reason"] = "penalised-once"
                break
    # 5. A missed point whose mistake the marker can name gets that mistake's own feedback line (EM1b).
    for p, m in zip(points, question["markPoints"]):
        if p["awarded"] == 0 and p["reason"] != "penalised-once" and p["status"] == "auto":
            for mid, text in (m.get("misconceptions") or {}).items():
                if mid in _MISCONCEPTIONS and _MISCONCEPTIONS[mid](ctx):
                    p["feedback"] = text
                    p["misconception"] = mid
                    break
    total = sum(p["awarded"] or 0 for p in points)
    return {"points": points, "total": total, "max": question["marks"], "notes": notes}


def mark_answer_json(code, question_json):
    return json.dumps(mark_answer(code, json.loads(question_json)))


# ---------- One check at a time: rung 4 steps (EM1) and block packs' Fix rung (EM4) ----------
# A step has one check (the same rules as the mark points). The same repairs are made (missing int(), quotes, a small
# syntax slip), but nothing is penalised: rung 4 is practice with Run allowed. Returns {"passed", "reason", "notes"};
# passed None = the code doesn't parse, so the step can't be checked.

def _needs_tests(chk):
    if chk.get("tests") or chk.get("groups"):
        return True
    return any(_needs_tests(c) for c in chk.get("checks", [])) or (bool(chk.get("structure")) and _needs_tests(chk["structure"]))


def check_step(code, question, check):
    src, tree, notes = _prepare(code, question)
    if tree is None:
        return {"passed": None, "reason": "does-not-parse", "notes": notes}
    runs = _runs_with_int_fallback(src, question, notes, tree) if _needs_tests(check) else {}
    ctx = {"tree": tree, "runs": runs, "test_by_id": {t["id"]: t for t in question.get("tests", [])}, "structure_only": False,
           "notes": notes, "code": code}
    ok = _check(check, ctx)
    return {"passed": bool(ok), "reason": check["rule"], "notes": notes}


def check_step_json(code, question_json, check_json):
    return json.dumps(check_step(code, json.loads(question_json), json.loads(check_json)))


def run_tests(code, question, test_ids):
    """Each named test run once, as the marker runs it (given code, files, random numbers, a function call), with ok:
    whether the run meets everything the test expects. For tests/exam-mode.js and the review docs."""
    by_id = {t["id"]: t for t in question.get("tests", [])}
    try:
        tree = ast.parse(code)
    except SyntaxError:
        tree = None
    out = {}
    for i in test_ids:
        r = _run_one(code, question, by_id[i], tree)
        r["ok"] = _test_ok(by_id[i], r, len(by_id[i].get("spare", [])))
        out[i] = r
    return out
