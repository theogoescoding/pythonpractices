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
# Content batch 1 (B1, B2, B4, B6, B8), general again:
#   - `input("…") = x` (the wrong way round) is turned round so the rest can be marked; x doesn't count as stored, and
#     the mark point that names it can say why ("wrong-way-round"); input_stored can ask for the nth input() in order;
#   - any (one of several checks), prints_in_loop (a print in a loop showing a value read from input()),
#     shows_text (a prompt or message in an input() or print()), has_loop, range_count (a for over range(…) that runs n
#     times), counter_used_in_loop, init_before_loop (a total or count set before the loop, not reset inside it) and
#     loops_over (every item of an array);
#   - repeat_count by "either" (inputs taken or lines output), update_in_if with op "add", loop_test_compares with a
#     variable (name) and for while True … if … break, compares with another variable (other), and a test's expectLine
#     (the text on one line of the output, ignoring case and spaces).
#   - after Theo's batch 1 review: shows_text matches whole words, and withInputVar asks for a print() that also shows
#     a value read from input(); repeat_count by "products" (the lines holding the expected results, so a heading line
#     doesn't count); update_in_if atLeast (the if tests "at least n"); prints_nothing (a test that shows nothing);
#     the named mistake stop-zero-gt (while x > 0 when the question says until 0 is entered, decision 35).
# Content batch 2 (B5, B10, B11, B12): text joined to a number with + and no str() is rerun as if str() were there
# (note str-added, no penalty: the exam ignores casting); x for multiply is repaired as a slip (penalised once);
# indexes_with_counter (an array indexed by the loop's counter, or a for-each over it), compares_bound (a condition
# tests at least / at most n), input_not_cast, adds_terms, assigns_op, prints_variable and stores_in_array.
# Content batch 3 (B7, B9): calls_given with args / argFromInput, assigns_call, computes_with_params, prints_param and
# no_input_in_function; any call written the wrong way round (vat(40) = tax); repairs for a space in a def name and a
# given function called without brackets (vat 40).
# 2026 paper (decision 42): a total can be output inside the loop or after it where the question doesn't demand after
# (prints_result); a loop one item too far or too short over an array is marked as the right loop, with a note
# (offByOne); closing a file is never a mark (closeNote); a file name with one quote missing is read as unquoted; the
# three outcomes of a comparison follow through on the student's own counts (outcomes_follow); and the rules for the
# three new questions (counts_filled, prints_counts, compares_counts, adds_only_valid, multiplies_inputs,
# opens_before_write, writes_result).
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


def _repair_syntax(src, funcs=()):
    """Add a missing ':', turn => and =< into >= and <=, and '=' into '==' in if/elif/while conditions; batch 3: join a
    function name written with a space in its def line (def to Minutes( -> def toMinutes(), and put the brackets round
    the argument of a call to a given function written without them (vat 40 -> vat(40)). Returns (new_src, changed)."""
    out, changed = [], False
    for line in src.split("\n"):
        d = re.match(r"^(\s*def\s+)([A-Za-z_]\w*(?:[ \t]+[A-Za-z_]\w*)+)(\s*\()", line)
        if d:
            line = d.group(1) + re.sub(r"\s+", "", d.group(2)) + d.group(3) + line[d.end():]
            changed = True
        bracketed = _fix_brackets(line, funcs)
        if bracketed != line:
            line = bracketed
            changed = True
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
        timed = _fix_times(line)
        if timed != line:
            line = timed
            changed = True
        out.append(line)
    return "\n".join(out), changed


# Content batch 2 (B12): x written for multiply (cost = price x 3). Python can't read it, so it is repaired as a slip,
# like = for ==, and penalised once. Only outside quoted text, and never after a keyword (for x in …) or before one.
_TIMES_X = re.compile(r"(?<=[\w)\]])\s+x\s+(?=[\w(\[])")
_KEYWORDS = {"for", "in", "if", "elif", "else", "while", "and", "or", "not", "is", "return", "import", "from", "def", "lambda",
             "del", "global", "with", "as", "print"}


def _fix_brackets(line, funcs):
    """A call to one of `funcs` (the given functions) with no brackets: name, a space, then one value (a number, a name
    or quoted text) gets the brackets put round that value. Outside quoted text only."""
    for name in funcs:
        pat = re.compile(r"(?<![\w.])" + re.escape(name) + r"[ \t]+(\"(?:[^\"\\]|\\.)*\"|'(?:[^'\\]|\\.)*'|[A-Za-z_0-9.]+)")
        pos = 0
        while True:
            m = pat.search(line, pos)
            if not m:
                break
            before = line[:m.start()]
            if before.count('"') % 2 or before.count("'") % 2 or re.search(r"\bdef\s*$", before):
                pos = m.end()
                continue
            line = line[:m.start()] + name + "(" + m.group(1) + ")" + line[m.end():]
            pos = m.start() + len(name) + len(m.group(1)) + 2
    return line


def _fix_times(line):
    parts = re.split(r"(\"(?:[^\"\\]|\\.)*\"|'(?:[^'\\]|\\.)*')", line)
    for i in range(0, len(parts), 2):
        seg = parts[i]

        def sub(m, seg=seg):
            word = re.search(r"(\w+)\s*$", seg[:m.start()])
            after = re.match(r"(\w+)", seg[m.end():])
            if (word and word.group(1) in _KEYWORDS) or (after and after.group(1) in _KEYWORDS):
                return m.group(0)
            return " * "
        parts[i] = _TIMES_X.sub(sub, seg)
    return "".join(parts)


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
                # Batch 6 (C5): not a keyword, so with two missing (c != "A" and != "B" and != "C") the second gets c too.
                lefts = [x for x in _LEFT.findall(cond[:mm.start()]) if x not in ("and", "or", "not")]
                return mm.group(1) + mm.group(2) + (lefts[-1] + " " if lefts else "") + mm.group(3)
            fixed = _MISSING.sub(put_back, cond)
            if fixed != cond:
                line = m.group(1) + fixed
                changed = True
        out.append(line)
    return "\n".join(out), changed


# `input("Name: ") = name` (batch 1, B1; OCR 2025 6(a)(i)): the assignment written the wrong way round. Python can't
# read it, so the line is turned round and the rest can be marked; the variable it was meant to store doesn't count as
# stored (input_stored), so only the mark point that names it is lost, with the mistake's own feedback line
# ("wrong-way-round"). Never a syntax slip, so nothing is penalised once for it.
# Batch 3 (B9): any call on the left counts the same way (vat(40) = tax), not only input().
_WRONG_WAY = re.compile(r"^(\s*)((?:(?:int|float|str)\(\s*)?[A-Za-z_][\w.]*\(.*\)(?:\s*\))?)\s*=(?!=)\s*([A-Za-z_]\w*)\s*$")


def _repair_wrong_way(src):
    """Returns (new_src, [the variables written on the right of the =])."""
    out, names = [], []
    for line in src.split("\n"):
        m = _WRONG_WAY.match(line)
        if m:
            line = m.group(1) + m.group(3) + " = " + m.group(2).strip()
            names.append(m.group(3))
        out.append(line)
    return "\n".join(out), names


# open("guests.txt, "r") or open(guests.txt", "r") (decision 42): one quote of the file name missing. Python can't read
# it, so the lone quote is taken off: the name is then unquoted, which loses the mark for opening the file (once) and
# nothing else.
_HALF_QUOTE = re.compile(r"""(\bopen\(\s*)(?:["']([A-Za-z_]\w*\.[A-Za-z]\w*)(?=\s*[,)])|([A-Za-z_]\w*\.[A-Za-z]\w*)["'](?=\s*[,)]))""")


def _repair_half_quote(src):
    out = _HALF_QUOTE.sub(lambda m: m.group(1) + (m.group(2) or m.group(3)), src)
    return out, out != src


def _wrong_way_lines(code):
    """The line numbers (from 1) of the lines written the wrong way round. A repair keeps every line where it was."""
    return {i + 1 for i, line in enumerate(str(code).split("\n")) if _WRONG_WAY.match(line)}


def _input_calls(tree, skip_lines=()):
    """Each input() in the code, in order: the variable it is stored in (x = input(), x = int(input()) …), or None."""
    stored = {}
    for n in ast.walk(tree):
        if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name) and n.lineno not in skip_lines:
            for c in ast.walk(n.value):
                if _is_input_call(c):
                    stored[id(c)] = n.targets[0].id
    calls = sorted((n for n in ast.walk(tree) if _is_input_call(n)), key=lambda n: (n.lineno, n.col_offset))
    return [stored.get(id(c)) for c in calls]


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


def _stop_zero_gt(ctx):
    """while x > 0 (or x >= 1, 0 < x) where the question says "until 0 is entered" (decision 35, OCR 2022 5(e)): the
    loop must test for 0 itself (!= 0), even when no negative number can be entered. A mark point that stops on 0 names
    it with failIf, since tests without negative numbers can't see it."""
    for loop in (n for n in ast.walk(ctx["tree"]) if isinstance(n, ast.While)):
        for c in (x for x in ast.walk(loop.test) if isinstance(x, ast.Compare) and len(x.ops) == 1):
            a, b, op = c.left, c.comparators[0], c.ops[0]
            k = ast.literal_eval(b) if _is_constant(b) else None
            j = ast.literal_eval(a) if _is_constant(a) else None
            if (k is not None and j is None and ((isinstance(op, ast.Gt) and k == 0) or (isinstance(op, ast.GtE) and k == 1))) or \
                    (j is not None and k is None and ((isinstance(op, ast.Lt) and j == 0) or (isinstance(op, ast.LtE) and j == 1))):
                return True
    return False


def _wrong_way_round(ctx):
    """input("…") = x (batch 1, B1): found while repairing the answer (its note), since Python can't read it."""
    return "wrong-way-round" in ctx.get("notes", [])


# Mistakes the marker can name. A mark point lists the ones it has a feedback line for, in "misconceptions"
# ({id: feedback}); when that point is missed and the mistake is in the answer, its line replaces the point's feedback.
# A check can also list mistakes that lose it on their own (failIf), for a mistake the tests can't see.
def _and_or_swapped(ctx):
    """and and or swapped in a range check (batch 6, C5): x < 11 and x > 18 can never be true, and x >= 11 or x <= 18 is
    always true, since every number is either at least 11 or at most 18. Found when one and/or compares the same variable
    with two numbers, one test pointing up and one down, whose ranges never overlap (and) or cover every number (or)."""
    for test in _tests_of_conditions(ctx["tree"]):
        for b in (x for x in ast.walk(test) if isinstance(x, ast.BoolOp)):
            bounds = {}
            for v in b.values:
                if not (isinstance(v, ast.Compare) and len(v.ops) == 1):
                    continue
                a, c, op = v.left, v.comparators[0], v.ops[0]
                if isinstance(a, ast.Name) and _is_constant(c):
                    name, k, flip = a.id, ast.literal_eval(c), False
                elif isinstance(c, ast.Name) and _is_constant(a):
                    name, k, flip = c.id, ast.literal_eval(a), True
                else:
                    continue
                if not isinstance(k, (int, float)) or isinstance(k, bool):
                    continue
                kinds = {ast.Lt: "lt", ast.LtE: "le", ast.Gt: "gt", ast.GtE: "ge"}
                kind = kinds.get(type(op))
                if not kind:
                    continue
                if flip:
                    kind = {"lt": "gt", "le": "ge", "gt": "lt", "ge": "le"}[kind]
                bounds.setdefault(name, []).append((kind, k))
            for got in bounds.values():
                ups = [(kd, k) for kd, k in got if kd in ("gt", "ge")]    # x > k: the values above k
                downs = [(kd, k) for kd, k in got if kd in ("lt", "le")]  # x < k: the values below k
                for ku, u in ups:
                    for kd, d in downs:
                        if isinstance(b.op, ast.And):
                            # x > u and x < d: empty when d <= u (or d < u with both ends included)
                            if d < u or (d == u and not (ku == "ge" and kd == "le")):
                                return True
                        else:
                            # x > u or x < d: every number when d > u (or d == u with an end included)
                            if d > u or (d == u and (ku == "ge" or kd == "le")):
                                return True
    return False


def _count_reset(ctx):
    """correct = 0 inside the loop that adds to it (decision 41, C7): the count or total is wiped every time round."""
    return any(_reset_in(loop, name) for loop in _loops(ctx["tree"]) for name in _accumulated(loop))


_MISCONCEPTIONS = {"always-true-or": _always_true_or, "or-constant": _or_constant, "missing-variable": _missing_variable,
                   "wrong-way-round": _wrong_way_round, "stop-zero-gt": _stop_zero_gt, "and-or-swapped": _and_or_swapped,
                   "count-reset": _count_reset}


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
    if test.get("expectFiles"):
        # Decision 42: closing isn't marked, so what was written to a file left open still counts.
        parts.append("for __exam_v in list(globals().values()):\n    if type(__exam_v).__name__ == 'TextIOWrapper' and not __exam_v.closed:\n"
                     "        __exam_v.flush()\n")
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
    # expectCase (batch 2, B10): each text is in the output with its case exactly as written (upper case matters),
    # ignoring spacing only.
    spaced = re.sub(r"\s+", " ", r["output"] or "")
    if any(re.sub(r"\s+", " ", x).strip() not in spaced for x in test.get("expectCase", [])):
        return False
    if "expectOutput" in test:
        want = [_norm(x) for x in str(test["expectOutput"]).split("\n") if x.strip()]
        got = [_norm(x) for x in (r["output"] or "").split("\n") if x.strip()]
        if want != got:
            return False
    # expectLine (batch 1): each text is on one line of the output (one message), ignoring case and every space (and,
    # batch 2, every colon), so
    # "Leeds to York" and "LeedstoYork" both count, but not "York to Leeds" or the stations on separate lines.
    # Batch 2 (B11): colons are ignored too, so "Your score is 42" and "Your score is: 42" both count. A text ending in a
    # number (B12) must match the whole number: "Bags: 5" isn't found in "Bags: 53" or "Bags: 5.375", but is in "Bags: 5.0".
    if test.get("expectLine"):
        lines = [re.sub(r"[\s:]+", "", x).lower() for x in (r["output"] or "").split("\n")]

        def on_line(w, ln):
            w = re.sub(r"[\s:]+", "", w).lower()
            if not w[-1:].isdigit():
                return w in ln
            return re.search(re.escape(w) + r"(?:\.0+)?(?!\.?\d)", ln) is not None
        if any(not any(on_line(w, ln) for ln in lines) for w in test["expectLine"]):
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


def _is_add_update(n, name=None):
    """x += …, or x = x + … (either side): a count or total going up."""
    if isinstance(n, ast.AugAssign) and isinstance(n.op, ast.Add) and isinstance(n.target, ast.Name):
        return name is None or n.target.id == name
    if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name) and \
            isinstance(n.value, ast.BinOp) and isinstance(n.value.op, ast.Add) and \
            any(isinstance(s, ast.Name) and s.id == n.targets[0].id for s in (n.value.left, n.value.right)):
        return name is None or n.targets[0].id == name
    return False


def _tests_at_least(test, n):
    """The condition is "x is at least n" for whole numbers: x >= n, x > n - 1, n <= x or n - 1 < x."""
    if not (isinstance(test, ast.Compare) and len(test.ops) == 1):
        return False
    a, b, op = test.left, test.comparators[0], test.ops[0]
    val = lambda e: ast.literal_eval(e) if _is_constant(e) else None
    if val(a) is None and val(b) is not None:
        return (isinstance(op, ast.GtE) and val(b) == n) or (isinstance(op, ast.Gt) and val(b) == n - 1)
    if val(b) is None and val(a) is not None:
        return (isinstance(op, ast.LtE) and val(a) == n) or (isinstance(op, ast.Lt) and val(a) == n - 1)
    return False


def _tests_at_most(test, n):
    """The condition is "x is at most n" for whole numbers: x <= n, x < n + 1, n >= x or n + 1 > x."""
    if not (isinstance(test, ast.Compare) and len(test.ops) == 1):
        return False
    a, b, op = test.left, test.comparators[0], test.ops[0]
    val = lambda e: ast.literal_eval(e) if _is_constant(e) else None
    if val(a) is None and val(b) is not None:
        return (isinstance(op, ast.LtE) and val(b) == n) or (isinstance(op, ast.Lt) and val(b) == n + 1)
    if val(b) is None and val(a) is not None:
        return (isinstance(op, ast.GtE) and val(a) == n) or (isinstance(op, ast.Gt) and val(a) == n + 1)
    return False


def _update_target(u):
    return u.target.id if isinstance(u, ast.AugAssign) else u.targets[0].id


def _constant_assigns(stmt):
    """[(name, value)] for name = <constant>, a = b = <constant> and a, b = <constant>, <constant>."""
    out = []
    if not isinstance(stmt, ast.Assign):
        return out
    for t in stmt.targets:
        if isinstance(t, ast.Name) and _is_constant(stmt.value):
            out.append((t.id, ast.literal_eval(stmt.value)))
        elif isinstance(t, ast.Tuple) and isinstance(stmt.value, ast.Tuple) and len(t.elts) == len(stmt.value.elts):
            out += [(a.id, ast.literal_eval(b)) for a, b in zip(t.elts, stmt.value.elts) if isinstance(a, ast.Name) and _is_constant(b)]
    return out


def _range_count(call):
    """How many times for … in range(…) runs, when its arguments are numbers (else None)."""
    if not (isinstance(call, ast.Call) and isinstance(call.func, ast.Name) and call.func.id == "range" and 1 <= len(call.args) <= 3):
        return None
    if not all(_is_constant(a) for a in call.args):
        return None
    try:
        return len(range(*[ast.literal_eval(a) for a in call.args]))
    except (TypeError, ValueError):
        return None


def _loop_set_names(loop):
    """Names given a new value inside a loop (a total, a count, a highest and the name with it)."""
    out = set()
    for n in ast.walk(loop):
        if isinstance(n, ast.Assign):
            out |= {t.id for t in n.targets if isinstance(t, ast.Name) and not _contains_input(n.value)}
        elif isinstance(n, ast.AugAssign) and isinstance(n.target, ast.Name):
            out.add(n.target.id)
    return out


def _counters(tree):
    """Names that count: added to inside a loop, or set to 0 at the top of the program."""
    names = {n for s in tree.body for n, v in _constant_assigns(s) if _same_value(v, 0)}
    for loop in _loops(tree):
        names |= {_update_target(u) for u in ast.walk(loop) if _is_add_update(u)}
    return names


def _last_lines_ok(test, r):
    """The expected numbers and text are in the last lines output, so a total shown every time round the loop is judged on
    its final value. A print inside an if shows nothing when nothing matches: that is right when every number is 0."""
    lines = [x for x in (r["output"] or "").split("\n") if x.strip()]
    want = [float(e) for e in test.get("expectNumbers", [])]
    if not lines:
        return bool(want) and all(e == 0 for e in want) and not test.get("expectText")
    tail = "\n".join(lines[-max(1, len(want), len(test.get("expectText", []))):])
    nums = _numbers(tail)
    if any(e not in nums for e in want):
        return False
    return _text_ok(test, dict(r, output=tail))


def _item_test(test, item):
    """Which branch of `if test:` runs for a filled slot: "body", "orelse" or None (the test isn't about "")."""
    if item(test):
        return "body"
    if isinstance(test, ast.UnaryOp) and isinstance(test.op, ast.Not) and item(test.operand):
        return "orelse"
    if not (isinstance(test, ast.Compare) and len(test.ops) == 1):
        return None
    a, b, op = test.left, test.comparators[0], test.ops[0]
    for x, y in ((a, b), (b, a)):
        if item(x) and isinstance(y, ast.Constant) and y.value == "":
            return "body" if isinstance(op, ast.NotEq) else "orelse" if isinstance(op, ast.Eq) else None
    if isinstance(a, ast.Call) and isinstance(a.func, ast.Name) and a.func.id == "len" and a.args and item(a.args[0]) and _is_constant(b):
        k = ast.literal_eval(b)
        if (isinstance(op, ast.Gt) and k == 0) or (isinstance(op, ast.GtE) and k == 1) or (isinstance(op, ast.NotEq) and k == 0):
            return "body"
        if isinstance(op, ast.Eq) and k == 0:
            return "orelse"
    return None


def _filled_counters(tree, name):
    """The counters that go up only for the filled slots ("" skipped) of the array `name`."""
    each = {t for loop in _loops(tree) if isinstance(loop, ast.For) and isinstance(loop.iter, ast.Name) and loop.iter.id == name
            for t in _names_in(loop.target)}

    def item(e):
        if isinstance(e, ast.Subscript):
            return isinstance(e.value, ast.Name) and e.value.id == name
        return isinstance(e, ast.Name) and e.id in each
    found = set()
    for n in ast.walk(tree):
        if isinstance(n, ast.If) and _inside_loop(tree, n):
            branch = _item_test(n.test, item)
            if branch:
                found |= {_update_target(u) for s in getattr(n, branch) for u in ast.walk(s) if _is_add_update(u)}
    return found


def _input_products(tree, ops=(ast.Mult,)):
    """(the calculations that use two inputs, the names that hold one)."""
    ivars = set(_input_vars(tree))

    def values(e):
        return (_names_in(e) & ivars) | ({"input()"} if _contains_input(e) else set())
    calcs = [b for b in ast.walk(tree) if isinstance(b, ast.BinOp) and isinstance(b.op, ops) and values(b.left) and values(b.right)
             and len(values(b.left) | values(b.right)) >= (1 if _contains_input(b) else 2)]
    held = {t.id for n in ast.walk(tree) if isinstance(n, ast.Assign) and any(x is c for c in calcs for x in ast.walk(n.value))
            for t in n.targets if isinstance(t, ast.Name)}
    return calcs, held


def _write_calls(tree):
    return [c for c in ast.walk(tree) if isinstance(c, ast.Call) and (
        (isinstance(c.func, ast.Attribute) and c.func.attr in ("write", "writelines")) or
        (isinstance(c.func, ast.Name) and c.func.id == "print" and any(k.arg == "file" for k in c.keywords)))]


def _outcomes_follow(tree, messages):
    """The if (after the loop) comparing two of the student's own counts or totals, run on its own with made-up values:
    first bigger, second bigger, equal must each show their own message. So a right comparison keeps the mark when the
    counting before it is wrong (decision 21's follow-through). "First" is the one given a value first in the program."""
    counters = _counters(tree)
    order = []
    for n in sorted((x for x in ast.walk(tree) if isinstance(x, (ast.Assign, ast.AugAssign))), key=lambda x: (x.lineno, x.col_offset)):
        for t in (n.targets if isinstance(n, ast.Assign) else [n.target]):
            for x in ast.walk(t):
                if isinstance(x, ast.Name) and x.id not in order:
                    order.append(x.id)
    for n in tree.body:
        if not isinstance(n, ast.If):
            continue
        used = set()
        for sub in ast.walk(n):
            if isinstance(sub, ast.If):
                used |= _names_in(sub.test)
        pair = [v for v in order if v in used and v in counters]
        if len(pair) != 2 or used != set(pair):
            continue
        ok = True
        for k, (x, y) in enumerate(((7, 3), (3, 7), (5, 5))):
            prog = "%s = %d\n%s = %d\n%s\n" % (pair[0], x, pair[1], y, ast.unparse(n))
            r = _run_limited(prog, [], MAX_LINES)
            out = _norm(r.get("output"))
            if r.get("error") or _norm(messages[k]) not in out or any(_norm(m) in out for j, m in enumerate(messages) if j != k):
                ok = False
                break
        if ok:
            return True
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
        # Not the lines written the wrong way round (input("…") = x, turned round so the rest could be marked).
        swapped = _wrong_way_lines(ctx.get("code") or "")
        if chk.get("nth"):
            # The nth input() in the code (batch 1: "takes the start … and the end …") is stored in a variable, and
            # with distinctVars in one the earlier inputs weren't stored in.
            calls = _input_calls(tree, swapped)
            k = chk["nth"]
            if len(calls) < k or not calls[k - 1]:
                return False
            return not chk.get("distinctVars") or calls[k - 1] not in calls[:k - 1]
        names = [n.targets[0].id for n in ast.walk(tree) if isinstance(n, ast.Assign) and len(n.targets) == 1 and
                 isinstance(n.targets[0], ast.Name) and _contains_input(n.value) and n.lineno not in swapped] + \
                [t.id for n in ast.walk(tree) if isinstance(n, ast.Assign) and len(n.targets) > 1 and _contains_input(n.value)
                 and n.lineno not in swapped for t in n.targets if isinstance(t, ast.Name)]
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
    if rule == "compares_input_with_picked":
        # An input compared with the thing picked at random (or something made from it), not with words[i].
        def _random(node):
            return any(_calls_named(node, f) for f in ("randint", "randrange", "choice"))
        picked, grew = set(), True
        while grew:
            grew = False
            for n in ast.walk(tree):
                if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name) \
                        and n.targets[0].id not in picked \
                        and (_random(n.value) or any(isinstance(x, ast.Name) and x.id in picked for x in ast.walk(n.value))):
                    picked.add(n.targets[0].id)
                    grew = True
        ivars = set(_input_vars(tree))

        def _typed(node):
            return any(isinstance(x, ast.Name) and x.id in ivars for x in ast.walk(node))

        def _shown(node):
            return _random(node) or any(isinstance(x, ast.Name) and x.id in picked - ivars for x in ast.walk(node))
        for n in ast.walk(tree):
            if isinstance(n, ast.Compare) and len(n.comparators) == 1 and isinstance(n.ops[0], (ast.Eq, ast.NotEq)):
                a, b = n.left, n.comparators[0]
                if (_typed(a) and _shown(b)) or (_typed(b) and _shown(a)):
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
    # ----- 2026 paper (decision 42) -----
    if rule == "prints_result":
        # The result is output after the loop, or inside it (the question doesn't say after): the last value shown is
        # the right one.
        inside = any(_names_in(a) & _loop_set_names(loop) for loop in _loops(tree) for p in _print_calls(loop) for a in p.args)
        if not (inside or _print_after_loop(tree) or (chk.get("text") and any(_print_calls(s) for s in tree.body))):
            return False
        if ctx.get("structure_only"):
            return True
        return all((not runs[t][0]["error"] or runs[t][0]["error"]["type"] in _LOOSE_ERRORS) and
                   _last_lines_ok(ctx["test_by_id"][t], runs[t][0]) for t in tests)
    if rule == "counts_filled":
        # A separate count of the filled slots of each array, set to 0 before the loop and not reset inside it.
        zero = {n for s in tree.body for n, v in _constant_assigns(s) if _same_value(v, 0)}
        used = []
        for name in chk["names"]:
            good = [c for c in _filled_counters(tree, name) if c in zero and c not in used and
                    not any(_reset_in(loop, c) for loop in _loops(tree))]
            if not good:
                return False
            used.append(sorted(good)[0])
        return True
    if rule == "prints_counts":
        # Two different counts are each output with words.
        shown = set()
        for p in _print_calls(tree):
            if any(isinstance(x, ast.Constant) and isinstance(x.value, str) and x.value.strip() for a in p.args for x in ast.walk(a)):
                shown |= {x for a in p.args for x in _names_in(a)}
        return len(shown & _counters(tree)) >= 2
    if rule == "compares_counts":
        counters = _counters(tree)
        for t in _tests_of_conditions(tree):
            for c in (x for x in ast.walk(t) if isinstance(x, ast.Compare)):
                if len({s.id for s in [c.left] + list(c.comparators) if isinstance(s, ast.Name)} & counters) >= 2:
                    return True
        return False
    if rule == "outcomes_follow":
        return _outcomes_follow(tree, chk["messages"])
    if rule == "shows_totals":
        # One print() shows the student's own result(s): at least `count` values set in a loop (or worked out from one),
        # one of them a count (`of` "count": goes up by a number) or a total (`of` "total": goes up by a value). With
        # `after`, that print isn't inside a loop; with `message`, it shows words too.
        updates = [u for loop in _loops(tree) for u in ast.walk(loop)
                   if (isinstance(u, ast.AugAssign) and isinstance(u.target, ast.Name)) or
                   (isinstance(u, ast.Assign) and len(u.targets) == 1 and isinstance(u.targets[0], ast.Name) and
                    _update_target(u) in _accumulated(u))]
        by_number = lambda u: not (_names_in(u.value) - {_update_target(u)}) and not _contains_input(u.value)
        mine = {_update_target(u) for u in updates if by_number(u) == (chk.get("of") == "count")}
        shown = {n for loop in _loops(tree) for n in _loop_set_names(loop)}
        for n in (x for x in ast.walk(tree) if isinstance(x, ast.Assign)):
            if _names_in(n.value) & mine:
                made = {t.id for t in n.targets if isinstance(t, ast.Name)}
                shown |= made
                mine |= made
        for p in _print_calls(tree):
            used = {x for a in p.args for x in _names_in(a)}
            if chk.get("after") and _inside_loop(tree, p):
                continue
            if chk.get("message") and not any(isinstance(x, ast.Constant) and isinstance(x.value, str) for a in p.args for x in ast.walk(a)):
                continue
            if used & mine and len(used & shown) >= chk.get("count", 1):
                return True
        return False
    if rule == "adds_only_valid":
        # Something is added to a total in a loop, and a value just typed in is never added before it has been checked
        # (by the loop's condition coming round again, or by an if).
        ivars = set(_input_vars(tree))
        unchecked = False

        def uses_input(u):
            return bool(_names_in(u.value) & ivars)
        for s in tree.body:
            if isinstance(s, (ast.For, ast.While)):
                break
            if any(_is_add_update(u) and uses_input(u) for u in [s]) or \
                    (isinstance(s, ast.Assign) and not _contains_input(s) and _names_in(s.value) & ivars):
                return False
        added = False
        for loop in _loops(tree):
            unchecked = False
            for s in loop.body:
                if isinstance(s, ast.Assign) and _contains_input(s.value):
                    unchecked = True
                elif isinstance(s, ast.If) and _has_break(s) and _names_in(s.test) & ivars:
                    unchecked = False
                    added = added or any(_is_add_update(u) for u in ast.walk(s))
                elif isinstance(s, ast.If):
                    added = added or any(_is_add_update(u) for u in ast.walk(s))
                elif _is_add_update(s):
                    if unchecked and uses_input(s):
                        return False
                    added = True
        return added
    if rule == "multiplies_inputs":
        return bool(_input_products(tree)[0])
    if rule == "opens_before_write":
        # The named file, in quote marks, is opened for writing on a line before anything is written.
        writes = _write_calls(tree)
        first = min((c.lineno for c in writes), default=None)
        for c in _calls_named(tree, "open"):
            if not (isinstance(c.func, ast.Name) and c.args and _is_constant(c.args[0]) and ast.literal_eval(c.args[0]) == chk["file"]):
                continue
            mode = c.args[1] if len(c.args) > 1 else next((k.value for k in c.keywords if k.arg == "mode"), None)
            m = ast.literal_eval(mode) if mode is not None and _is_constant(mode) else None
            if m is not None and m.replace("t", "").replace("+", "") in ("w", "a") and (first is None or c.lineno <= first):
                return True
        return False
    if rule == "writes_result":
        # What is written is something worked out from both inputs (any operator: the wrong one loses its own mark).
        calcs, held = _input_products(tree, (ast.Mult, ast.Add, ast.Sub, ast.Div, ast.FloorDiv, ast.Pow, ast.Mod))
        return any(_names_in(a) & held or any(x is b for b in calcs for x in ast.walk(a)) for c in _write_calls(tree) for a in c.args)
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
                if chk.get("other"):  # compared with another variable (code1 with code2), not a value typed in
                    if any(isinstance(s, ast.Name) and s.id == chk["other"] for s in sides):
                        return True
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
        # The given function is called, not redefined. Batch 3 (B9): with args, a call with exactly those values (vat(40),
        # freeSeats("Red")); with argFromInput, a call whose first argument is a value read from input().
        calls = _calls_named(tree, chk["name"])
        # allowDefined (batch 3, B7): the answer's own function, called (timer(7) after def timer(minutes):).
        if not calls or (_function(tree, chk["name"]) is not None and not chk.get("allowDefined")):
            return False
        if "args" in chk:
            # A variable set to a constant counts as that value (price = 40, then vat(price)).
            consts = dict(kv for s in ast.walk(tree) for kv in _constant_assigns(s))

            def value(a):
                if _is_constant(a):
                    return ast.literal_eval(a), True
                if isinstance(a, ast.Name) and a.id in consts:
                    return consts[a.id], True
                return None, False
            calls = [c for c in calls if len(c.args) == len(chk["args"]) and
                     all(value(a)[1] and _same_value(value(a)[0], v) for a, v in zip(c.args, chk["args"]))]
        if chk.get("argFromInput"):
            ivars = set(_input_vars(tree))
            calls = [c for c in calls if c.args and (_contains_input(c.args[0]) or
                                                     any(isinstance(x, ast.Name) and x.id in ivars for x in ast.walk(c.args[0])))]
        return bool(calls)
    # ----- Content batch 3 (B7, B9) -----
    if rule == "assigns_call":
        # The variable `name` is given the result of a call to `func` (tax = vat(40)); not a line written the wrong way
        # round (vat(40) = tax), which is turned round for marking but doesn't count as stored.
        swapped = _wrong_way_lines(ctx.get("code") or "")
        return any(isinstance(n, ast.Assign) and n.lineno not in swapped and any(isinstance(x, ast.Name) and x.id == chk["name"] for x in n.targets)
                   and _calls_named(n.value, chk["func"]) for n in ast.walk(tree))
    if rule == "computes_with_params":
        # Inside the function `name`, an `op` (* / + - …) works on its parameters: two different parameters (length *
        # width), or, with `value`, a parameter and that number (hours * 60).
        f = _function(tree, chk["name"])
        if f is None:
            return False
        params = {a.arg for a in f.args.args}
        ops = {"*": ast.Mult, "/": ast.Div, "+": ast.Add, "-": ast.Sub, "//": ast.FloorDiv, "%": ast.Mod, "**": ast.Pow}
        isp = lambda e: isinstance(e, ast.Name) and e.id in params
        isv = lambda e: _is_constant(e) and _same_value(ast.literal_eval(e), chk["value"])
        for b in ast.walk(f):
            if isinstance(b, ast.BinOp) and isinstance(b.op, ops[chk["op"]]):
                if "value" in chk and ((isp(b.left) and isv(b.right)) or (isv(b.left) and isp(b.right))):
                    return True
                if "value" not in chk and isp(b.left) and isp(b.right) and b.left.id != b.right.id:
                    return True
        return False
    if rule == "not":
        # The check in `check` fails (batch 3: "the parameters are overwritten with input()", to judge a mark on the code).
        return not _check(chk["check"], ctx)
    if rule == "returns_or_prints":
        # Each call test gets its expectReturn, returned or (B7 Delivery) printed as the only number output instead.
        f = _function(tree, chk["name"])
        if f is None:
            return False
        for t in tests:
            r, want = runs[t][0], ctx["test_by_id"][t].get("expectReturn")
            if r["error"]:
                return False
            if "ret" in r["dump"] and r["dump"]["ret"] is not None and _same_value(r["dump"]["ret"], want):
                continue
            if r["dump"].get("ret") is None and isinstance(want, (int, float)) and _numbers(r["output"]) == [float(want)]:
                continue
            return False
        return True
    # ----- Content batch 6 (C5–C8), judged on the code -----
    if rule == "compares_len":
        # A condition compares len(…) with `value` (len(pin) == 4, len(pin) != 4).
        for t in _tests_of_conditions(tree):
            for c in (x for x in ast.walk(t) if isinstance(x, ast.Compare) and len(x.ops) == 1):
                sides = [c.left, c.comparators[0]]
                if any(isinstance(s, ast.Call) and isinstance(s.func, ast.Name) and s.func.id == "len" for s in sides) and \
                        any(_is_constant(s) and _same_value(ast.literal_eval(s), chk["value"]) for s in sides):
                    return True
        return False
    if rule == "compares_all":
        # One variable is compared with every value in `values`, written out each time (c != "A" and c != "B" …), or with
        # in / not in a list of them all.
        want = set(chk["values"])
        seen = {}
        for t in _tests_of_conditions(tree):
            for c in (x for x in ast.walk(t) if isinstance(x, ast.Compare) and len(x.ops) == 1):
                left, right, op = c.left, c.comparators[0], c.ops[0]
                if isinstance(op, (ast.In, ast.NotIn)) and isinstance(left, ast.Name) and isinstance(right, (ast.List, ast.Tuple, ast.Set)):
                    vals = {ast.literal_eval(e) for e in right.elts if _is_constant(e)}
                    seen.setdefault(left.id, set()).update(vals)
                for a, b in ((left, right), (right, left)):
                    if isinstance(a, ast.Name) and _is_constant(b) and isinstance(op, (ast.Eq, ast.NotEq)):
                        seen.setdefault(a.id, set()).add(ast.literal_eval(b))
        return any(want <= v for v in seen.values())
    if rule == "compares_expr":
        # An if compares a value with a op b (op "+" or "*", of two variables), or with a variable that holds it.
        ops = {"+": ast.Add, "*": ast.Mult, "-": ast.Sub}
        def is_expr(e):
            return isinstance(e, ast.BinOp) and isinstance(e.op, ops[chk["op"]]) and isinstance(e.left, ast.Name) and isinstance(e.right, ast.Name)
        held = {t.id for n in ast.walk(tree) if isinstance(n, ast.Assign) and is_expr(n.value) for t in n.targets if isinstance(t, ast.Name)}
        for t in _tests_of_conditions(tree):
            for c in (x for x in ast.walk(t) if isinstance(x, ast.Compare)):
                if any(is_expr(s) or (isinstance(s, ast.Name) and s.id in held) for s in [c.left] + list(c.comparators)):
                    return True
        return False
    if rule == "compares_cell":
        # A condition compares a cell of the table `name` in column `col` (table[i][col], or row[col] in a for-each over
        # the table) with a value read from input() (with "input") or with the text `value`.
        name, col = chk["name"], chk["col"]
        ivars = set(_input_vars(tree))
        rows = {t for loop in _loops(tree) if isinstance(loop, ast.For) and isinstance(loop.iter, ast.Name) and loop.iter.id == name for t in _names_in(loop.target)}
        def is_cell(e):
            if not (isinstance(e, ast.Subscript) and _is_constant(e.slice) and _same_value(ast.literal_eval(e.slice), col)):
                return False
            v = e.value
            return (isinstance(v, ast.Subscript) and isinstance(v.value, ast.Name) and v.value.id == name) or (isinstance(v, ast.Name) and v.id in rows)
        def is_other(e):
            if chk.get("with", "input") == "input":
                return (isinstance(e, ast.Name) and e.id in ivars) or _contains_input(e)
            return _is_constant(e) and _same_value(ast.literal_eval(e), chk["with"])
        for t in _tests_of_conditions(tree):
            for c in (x for x in ast.walk(t) if isinstance(x, ast.Compare) and len(x.ops) == 1):
                a, b = c.left, c.comparators[0]
                if (is_cell(a) and is_other(b)) or (is_cell(b) and is_other(a)):
                    return True
        return False
    if rule == "compares_after_loop":
        # After the loop (not inside one), an if compares two totals built up in a loop (total1 > total2).
        totals = set()
        for loop in _loops(tree):
            totals |= _accumulated(loop)
        for n in ast.walk(tree):
            if isinstance(n, ast.If) and not _inside_loop(tree, n):
                for c in (x for x in ast.walk(n.test) if isinstance(x, ast.Compare)):
                    names = {s.id for s in [c.left] + list(c.comparators) if isinstance(s, ast.Name)}
                    if len(names & totals) >= 2:
                        return True
        return False
    # ----- Content batch 5 (C2–C4), judged on the code -----
    if rule == "loops_input_times":
        # A loop that runs as many times as the number typed in (the first input() stored, or the `nth`): for i in
        # range(n), range(0, n) or range(1, n + 1), or a while loop whose test uses n.
        stored = [v for v in _input_calls(tree) if v]
        k = chk.get("nth", 1)
        if len(stored) < k:
            return False
        v = stored[k - 1]
        is_v = lambda e: isinstance(e, ast.Name) and e.id == v
        for n in ast.walk(tree):
            if isinstance(n, ast.For) and isinstance(n.iter, ast.Call) and isinstance(n.iter.func, ast.Name) and n.iter.func.id == "range":
                a = n.iter.args
                if len(a) == 1 and is_v(a[0]):
                    return True
                if len(a) == 2 and _is_constant(a[0]) and ast.literal_eval(a[0]) == 0 and is_v(a[1]):
                    return True
                if len(a) == 2 and _is_constant(a[0]) and ast.literal_eval(a[0]) == 1 and isinstance(a[1], ast.BinOp) and \
                        isinstance(a[1].op, ast.Add) and is_v(a[1].left) and _is_constant(a[1].right) and ast.literal_eval(a[1].right) == 1:
                    return True
            if isinstance(n, ast.While) and v in _names_in(n.test):
                return True
        return False
    if rule == "average_after_loop":
        # After the loop (not inside one), a total built up in a loop is divided by the count: `by` "input" (a value typed
        # in) or a number (7).
        totals = set()
        for loop in _loops(tree):
            totals |= _accumulated(loop)
        ivars = set(_input_vars(tree))
        for n in ast.walk(tree):
            if isinstance(n, ast.BinOp) and isinstance(n.op, ast.Div) and isinstance(n.left, ast.Name) and n.left.id in totals and not _inside_loop(tree, n):
                by = chk.get("by", "input")
                if by == "input" and isinstance(n.right, ast.Name) and n.right.id in ivars:
                    return True
                if by != "input" and _is_constant(n.right) and _same_value(ast.literal_eval(n.right), by):
                    return True
        return False
    if rule == "sets_constant":
        # A variable is set to the number `value` at the top level of the program (count = 0, before any loop is written).
        return any(isinstance(s, ast.Assign) and _is_constant(s.value) and _same_value(ast.literal_eval(s.value), chk["value"]) for s in tree.body)
    if rule == "prints_message":
        # A print() that shows some text and a value together (a message).
        for p in _print_calls(tree):
            texts = any((isinstance(a, ast.Constant) and isinstance(a.value, str)) or isinstance(a, ast.JoinedStr) or
                        any(isinstance(x, ast.Constant) and isinstance(x.value, str) for x in ast.walk(a)) for a in p.args)
            values = any(_names_in(a) for a in p.args)
            if texts and values:
                return True
        return False
    # ----- Content batch 4 (B13–B17), judged on the code -----
    if rule == "indexes_2d":
        # A 2D index name[r][c] (ERL name[r, c] is rewritten to this) whose row and column match `row` and `col`: a number,
        # "counter" (a loop's counter), "any", or {"input": k} (the variable the kth input() is stored in). With `every`,
        # every 2D index of name must match; with colsCover [0, 1, 2], the constant columns used with that row cover them
        # all (or sum(name[row]) is used).
        name = chk["name"]
        ivars = [v for v in _input_calls(tree) if v]

        def fits(e, spec, counters):
            if spec == "any":
                return True
            if spec == "counter":
                return isinstance(e, ast.Name) and e.id in counters
            if isinstance(spec, dict) and "input" in spec:
                k = spec["input"]
                return isinstance(e, ast.Name) and len(ivars) >= k and e.id == ivars[k - 1]
            return _is_constant(e) and _same_value(ast.literal_eval(e), spec)
        found, cols, bad = False, set(), False
        for n in ast.walk(tree):
            if isinstance(n, ast.Subscript) and isinstance(n.value, ast.Subscript) and isinstance(n.value.value, ast.Name) and n.value.value.id == name:
                counters = set()
                for loop in _loops(tree):
                    if any(x is n for x in ast.walk(loop)):
                        counters |= _names_in(loop.target) if isinstance(loop, ast.For) else _names_in(loop.test)
                ok = fits(n.value.slice, chk.get("row", "any"), counters) and fits(n.slice, chk.get("col", "any"), counters)
                found = found or ok
                bad = bad or not ok
                if fits(n.value.slice, chk.get("row", "any"), counters) and _is_constant(n.slice):
                    cols.add(ast.literal_eval(n.slice))
        if chk.get("colsCover"):
            summed = any(isinstance(c, ast.Call) and isinstance(c.func, ast.Name) and c.func.id == "sum" and c.args and
                         isinstance(c.args[0], ast.Subscript) and isinstance(c.args[0].value, ast.Name) and c.args[0].value.id == name and
                         fits(c.args[0].slice, chk.get("row", "any"), set()) for c in ast.walk(tree))
            return summed or set(chk["colsCover"]) <= cols
        return found and not (chk.get("every") and bad)
    if rule == "loops_over_row":
        # A loop over one row of a 2D array: for x in rain[2]:, or for d in range(len(rain[2])):. Batch 6 (C8): row
        # {"input": k} is the row typed in (the variable the kth input() is stored in): for s in sales[shop]:.
        row = chk["row"]
        ivars = [v for v in _input_calls(tree) if v]

        def is_row(e):
            if not (isinstance(e, ast.Subscript) and isinstance(e.value, ast.Name) and e.value.id == chk["name"]):
                return False
            if isinstance(row, dict) and "input" in row:
                return isinstance(e.slice, ast.Name) and len(ivars) >= row["input"] and e.slice.id == ivars[row["input"] - 1]
            return _is_constant(e.slice) and _same_value(ast.literal_eval(e.slice), row)
        for n in ast.walk(tree):
            if isinstance(n, ast.For):
                if is_row(n.iter):
                    return True
                it = n.iter
                if isinstance(it, ast.Call) and isinstance(it.func, ast.Name) and it.func.id == "range" and len(it.args) == 1 and \
                        isinstance(it.args[0], ast.Call) and isinstance(it.args[0].func, ast.Name) and it.args[0].func.id == "len" and \
                        it.args[0].args and is_row(it.args[0].args[0]):
                    return True
        return False
    if rule == "uses_row":
        # Row `row` of the 2D array `name` is used (name[row], name[row][…], sum(name[row]), for x in name[row]), and no 2D
        # index of it uses another row as a number.
        name, row = chk["name"], chk["row"]
        subs = [n for n in ast.walk(tree) if isinstance(n, ast.Subscript) and isinstance(n.value, ast.Name) and n.value.id == name]
        if not any(_is_constant(s.slice) and _same_value(ast.literal_eval(s.slice), row) for s in subs):
            return False
        return not any(_is_constant(s.slice) and not _same_value(ast.literal_eval(s.slice), row) for s in subs)
    if rule == "casts":
        # At least `count` calls to `func` (int, float, str) round the variable `name`, or (input) round an input() or a
        # variable read from input().
        ivars = set(_input_vars(tree))
        # The item of a for-each over the array counts as the array (for kg in harvest[0]: int(kg)).
        aliases = {chk.get("name")} | {t for loop in _loops(tree) if isinstance(loop, ast.For) and chk.get("name") in _names_in(loop.iter)
                                       for t in _names_in(loop.target)}
        n_ok = 0
        for c in _calls_named(tree, chk["func"]):
            if not c.args or not isinstance(c.func, ast.Name):
                continue
            a = c.args[0]
            if "name" in chk and _names_in(a) & aliases:
                n_ok += 1
            elif chk.get("input") and (_contains_input(a) or (_names_in(a) & ivars)):
                n_ok += 1
        if chk["func"] == "str" and "name" in chk:
            # An f-string turns its values into text too: f"{surname}{year}".
            n_ok += sum(1 for v in ast.walk(tree) if isinstance(v, ast.FormattedValue) and _names_in(v.value) & aliases)
        return n_ok >= chk.get("count", 1)
    if rule == "adds_names":
        # One + expression that uses every variable in `names` (surname + str(year)).
        for n in ast.walk(tree):
            if isinstance(n, (ast.BinOp, ast.JoinedStr)) and (isinstance(n, ast.JoinedStr) or isinstance(n.op, ast.Add)) and set(chk["names"]) <= _names_in(n):
                return True  # an f-string joins its values too
        return False
    if rule == "opens_file":
        # open() with the file named `file`, or (paramOf) with a parameter of that function as its name, in `mode`
        # ("r" counts when no mode is given); a with-statement's open() counts too.
        f = _function(tree, chk["paramOf"]) if chk.get("paramOf") else None
        params = {a.arg for a in f.args.args} if f else set()
        for c in _calls_named(tree, "open"):
            if not (isinstance(c.func, ast.Name) and c.args):
                continue
            first = c.args[0]
            if chk.get("file") is not None and not (_is_constant(first) and ast.literal_eval(first) == chk["file"]):
                continue
            if chk.get("paramOf") and not (isinstance(first, ast.Name) and first.id in params):
                continue
            mode = c.args[1] if len(c.args) > 1 else next((k.value for k in c.keywords if k.arg == "mode"), None)
            m = ast.literal_eval(mode) if mode is not None and _is_constant(mode) else ("r" if mode is None else None)
            if m is not None and m.replace("t", "").replace("+", "") == chk.get("mode", "r"):
                return True
        return False
    if rule == "closes_file":
        # A file is closed: f.close(), or opened in a with-statement (which closes it).
        return any(isinstance(c.func, ast.Attribute) for c in _calls_named(tree, "close")) or any(
            isinstance(n, ast.With) and any(_calls_named(i.context_expr, "open") for i in n.items) for n in ast.walk(tree))
    if rule == "writes_value":
        # A write to a file (f.write(…), or print(…, file=f)) uses a parameter of the function `paramOf`, or (input) a
        # value read from input().
        f = _function(tree, chk["paramOf"]) if chk.get("paramOf") else None
        ok_names = ({a.arg for a in f.args.args} if f else set()) | (set(_input_vars(tree)) if chk.get("input") else set())
        for c in (n for n in ast.walk(f or tree) if isinstance(n, ast.Call)):
            is_write = isinstance(c.func, ast.Attribute) and c.func.attr in ("write", "writelines")
            is_print = isinstance(c.func, ast.Name) and c.func.id == "print" and any(k.arg == "file" for k in c.keywords)
            if (is_write or is_print) and any(_names_in(a) & ok_names or (chk.get("input") and _contains_input(a)) for a in c.args):
                return True
        return False
    if rule == "reads_file_loop":
        # A loop that reads the file a line at a time: for line in f (or f.readlines(), or a list read from it), or a
        # while loop with readline() inside.
        files = {t.id for n in ast.walk(tree) if isinstance(n, ast.Assign) and _calls_named(n.value, "open") for t in n.targets if isinstance(t, ast.Name)}
        files |= {i.optional_vars.id for n in ast.walk(tree) if isinstance(n, ast.With) for i in n.items
                  if i.optional_vars is not None and isinstance(i.optional_vars, ast.Name) and _calls_named(i.context_expr, "open")}
        lists = {t.id for n in ast.walk(tree) if isinstance(n, ast.Assign) and _calls_named(n.value, "readlines") for t in n.targets if isinstance(t, ast.Name)}
        for n in ast.walk(tree):
            if isinstance(n, ast.For):
                it = n.iter
                if (isinstance(it, ast.Name) and it.id in files | lists) or _calls_named(it, "open") or _calls_named(it, "readlines"):
                    return True
            if isinstance(n, ast.While) and _calls_named(n, "readline"):
                return True
        return False
    if rule == "running_extreme":
        # A running highest (find "max") or lowest ("min"): inside a loop, an if compares a value with a variable and sets
        # the variable to that value (if t < lowest: lowest = t; > or >= for max). compareOnly: the comparison is enough.
        # valueFrom: the value is an item of that array (sales[i]). alsoSets: the same if also sets something from that
        # array (the name that goes with it). safeStart: the variable doesn't start at a number that could beat every
        # value (for min, a number under safeStart; for max, a number over safeStart): it starts at an input, an item, or a
        # number no value can beat.
        mx = chk.get("find", "max") == "max"
        hits = []
        for loop in _loops(tree):
            for n in ast.walk(loop):
                if not (isinstance(n, ast.If) and isinstance(n.test, ast.Compare) and len(n.test.ops) == 1):
                    continue
                L, R, op = n.test.left, n.test.comparators[0], n.test.ops[0]
                for var, val, flip in ((R, L, False), (L, R, True)):
                    if not isinstance(var, ast.Name):
                        continue
                    if chk.get("valueFrom") and not (isinstance(val, ast.Subscript) and isinstance(val.value, ast.Name) and val.value.id == chk["valueFrom"]) and \
                            not isinstance(val, ast.Name):
                        continue
                    want_gt = mx != flip  # max: value > var (var on the right); flipped: var < value
                    if not isinstance(op, (ast.Gt, ast.GtE) if want_gt else (ast.Lt, ast.LtE)):
                        continue
                    sets = any(isinstance(s, ast.Assign) and any(isinstance(t, ast.Name) and t.id == var.id for t in s.targets) and
                               ast.dump(s.value) == ast.dump(val) for b in n.body for s in ast.walk(b))
                    if chk.get("compareOnly") or sets:
                        hits.append((n, var.id))
        if not hits:
            return False
        if chk.get("alsoSets"):
            # Batch 6: alsoSets "*" accepts any other variable set in the same if (winner = team), not only an array's item.
            arr = chk["alsoSets"]
            hits = [(n, v) for n, v in hits if any(isinstance(s, ast.Assign) and any(isinstance(t, ast.Name) and t.id != v for t in s.targets) and
                                                   (arr == "*" or any(isinstance(x, ast.Subscript) and isinstance(x.value, ast.Name) and x.value.id == arr for x in ast.walk(s.value)))
                                                   for b in n.body for s in ast.walk(b))]
            if not hits:
                return False
        if "safeStart" in chk:
            lim = chk["safeStart"]
            for _, v in hits:
                starts = [s.value for s in tree.body if isinstance(s, ast.Assign) and any(isinstance(t, ast.Name) and t.id == v for t in s.targets)]
                # min: a number start must be at least safeStart (9999); max: at most safeStart (0 for heights).
                if any(_is_constant(e) and isinstance(ast.literal_eval(e), (int, float)) and
                       (ast.literal_eval(e) < lim if not mx else ast.literal_eval(e) > lim) for e in starts):
                    return False
        return True
    if rule == "shows_random":
        # Inside a loop, an input() prompt or a print() shows a value made by randint (the question: 3 x 4 = ).
        rvars = {t.id for n in ast.walk(tree) if isinstance(n, ast.Assign) and any(_calls_named(n.value, f) for f in ("randint", "randrange"))
                 for t in n.targets if isinstance(t, ast.Name)}
        for loop in _loops(tree):
            for c in (n for n in ast.walk(loop) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in ("input", "print")):
                if any(_names_in(a) & rvars for a in c.args):
                    return True
        return False
    if rule == "compares_product":
        # An if compares a value with the product of two variables (answer == a * b), or with a variable that holds it.
        def is_prod(e):
            return isinstance(e, ast.BinOp) and isinstance(e.op, ast.Mult) and isinstance(e.left, ast.Name) and isinstance(e.right, ast.Name)
        prods = {t.id for n in ast.walk(tree) if isinstance(n, ast.Assign) and is_prod(n.value) for t in n.targets if isinstance(t, ast.Name)}
        for t in _tests_of_conditions(tree):
            for c in (x for x in ast.walk(t) if isinstance(x, ast.Compare)):
                sides = [c.left] + list(c.comparators)
                if any(is_prod(s) or (isinstance(s, ast.Name) and s.id in prods) for s in sides):
                    return True
        return False
    if rule == "stores_random":
        # The variable `name` is set from a random call (random.randint, randint, random.choice, randrange).
        return any(isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == chk["name"] for t in n.targets) and
                   any(_calls_named(n.value, f) for f in ("randint", "choice", "randrange")) for n in ast.walk(tree))
    if rule == "random_index":
        # An item of the array `name` picked at random: name[random.randint(…)] (or an index variable set from one), or
        # random.choice(name).
        rvars = {t.id for n in ast.walk(tree) if isinstance(n, ast.Assign) and any(_calls_named(n.value, f) for f in ("randint", "randrange"))
                 for t in n.targets if isinstance(t, ast.Name)}
        for n in ast.walk(tree):
            if isinstance(n, ast.Subscript) and isinstance(n.value, ast.Name) and n.value.id == chk["name"]:
                if any(_calls_named(n.slice, f) for f in ("randint", "randrange")) or (_names_in(n.slice) & rvars):
                    return True
        return any(c.args and isinstance(c.args[0], ast.Name) and c.args[0].id == chk["name"] for c in _calls_named(tree, "choice"))
    if rule == "prints_param":
        # A print() inside the function `name` shows one of its parameters (a procedure that outputs, B7).
        f = _function(tree, chk["name"])
        params = {a.arg for a in f.args.args} if f else set()
        return bool(params) and any(_names_in(p) & params for p in _print_calls(f))
    if rule == "no_input_in_function":
        # The function `name` exists and has no input() inside it (its values come from its parameters).
        f = _function(tree, chk["name"])
        return f is not None and not _contains_input(f)
    if rule == "file_contains":
        for t in tests:
            r, want = runs[t][0], ctx["test_by_id"][t].get("expectFiles") or {}
            if r["error"]:
                return False
            if any("file:" + k not in r["dump"] or _norm_file(r["dump"]["file:" + k]) != _norm_file(v) for k, v in want.items()):
                return False
        return True
    if rule == "call_in_loop":
        # count (batch 4, B17): at least that many calls inside a loop (two random numbers made inside it).
        return sum(1 for c in _calls_named(tree, chk["name"]) if _inside_loop(tree, c)) >= chk.get("count", 1)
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
        by = chk.get("by", "inputs")
        for t in tests:
            r, test = runs[t][0], ctx["test_by_id"][t]
            n_in = len(test.get("inputs", [])) + len(test.get("spare", [])) - r["inputsLeft"]
            lines = [x for x in (r["output"] or "").split("\n") if x.strip()]
            if chk.get("matching"):
                lines = [x for x in lines if _norm(chk["matching"]) in _norm(x)]
            # by "either" (batch 1, B4): the inputs taken or the lines output, so a loop that asks once before it starts
            # (one input, four lines) and one that shows two lines a time (four inputs, eight lines) both count.
            counts = [n_in] if by == "inputs" else [len(lines)] if by != "either" else [n_in, len(lines)]
            if by == "products":
                # Batch 1 review (B4 Times table): the lines holding the results, read from the number each line ends
                # with. Each expected number counts once, so a heading such as "Times table for 7" adds nothing, and a
                # line of text with no number is ignored; a line ending in a number that isn't expected (7 x 0 = 0,
                # 7 x 13 = 91) is a time round the loop too, so it counts.
                seen, extra = set(), 0
                for ln in lines:
                    nums = _numbers(ln)
                    if not nums:
                        continue
                    hit = [e for e in test.get("expectNumbers", []) if abs(float(e) - nums[-1]) < 1e-6]
                    if hit:
                        seen.add(float(hit[0]))
                    else:
                        extra += 1
                counts = [len(seen) + extra]
            if all(abs(n - chk["count"]) > tol for n in counts):
                return False
        return True
    if rule == "loop_test_compares":
        # The while test compares with the value (or, batch 1, with the variable `name`); a while True loop counts when
        # an if with a break inside it does.
        def hit(c):
            sides = [c.left] + list(c.comparators)
            if "name" in chk:
                return any(isinstance(s, ast.Name) and s.id == chk["name"] for s in sides)
            return any(_is_constant(s) and ast.literal_eval(s) == chk["value"] for s in sides)
        for loop in (n for n in ast.walk(tree) if isinstance(n, ast.While)):
            tests_ = [loop.test] + [s.test for s in ast.walk(loop) if isinstance(s, ast.If) and _has_break(s)]
            if any(hit(c) for t_ in tests_ for c in ast.walk(t_) if isinstance(c, ast.Compare)):
                return True
        return False
    if rule == "update_in_if":
        # op "add" (batch 1, B6): a count or total going up inside an if; the default is a value taken away (C1).
        upd = _is_add_update if chk.get("op") == "add" else _is_sub_update
        for n in ast.walk(tree):
            if not isinstance(n, ast.If):
                continue
            # atLeast (batch 1 review, B6 Passes): the if tests "at least n" (x >= 50, x > 49, 50 <= x, 49 < x).
            if "atLeast" in chk and not _tests_at_least(n.test, chk["atLeast"]):
                continue
            for s in n.body:
                for u in ast.walk(s):
                    if upd(u):
                        name = _update_target(u)
                        if chk.get("noResetInLoop") and any(_reset_in(loop, name) for loop in _loops(tree)):
                            continue
                        return True
        return False
    # ----- Batch 1 (B1, B2, B4, B6, B8) -----
    if rule == "shows_text":
        # The text is shown, as whole words: inside the prompt of an input() or in a print() (B1: "shows the prompt …").
        # withInputVar (batch 1 review, B1 Train journey): a print() that also shows a variable read from input().
        want = re.compile(r"(?<!\w)" + re.escape(_norm(chk["text"])) + r"(?!\w)")
        ivars = set(_input_vars(tree))
        kinds = ("print",) if chk.get("withInputVar") else ("input", "print")
        for c in (n for n in ast.walk(tree) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in kinds):
            if chk.get("withInputVar") and not (_names_in(c) & ivars):
                continue
            if any(isinstance(x, ast.Constant) and isinstance(x.value, str) and want.search(_norm(x.value)) for a in c.args for x in ast.walk(a)):
                return True
        return False
    if rule == "prints_nothing":
        # The named tests ran and showed nothing (batch 1 review, B6 Passes: a count never output is judged on the code).
        return all(not runs[t][0]["error"] and not (runs[t][0]["output"] or "").strip() for t in tests)
    # ----- Content batch 2 (B5, B10, B11, B12), judged on the code -----
    if rule == "compares_bound":
        # A condition tests "at least n" (atLeast: x >= n, x > n - 1, n <= x …) or "at most n" (atMost: x <= n, x < n + 1 …),
        # whole numbers: "more than 20" is atLeast 21, "fewer than 150" atMost 149. With `of` (B5), the value compared is
        # one item of that array (waits[i], or the item of a for-each over it), not the whole array (waits > 10).
        def item_of(e):
            if isinstance(e, ast.Subscript):
                while isinstance(e, ast.Subscript):
                    e = e.value
                return isinstance(e, ast.Name) and e.id == chk["of"]
            return isinstance(e, ast.Name) and any(isinstance(f, ast.For) and isinstance(f.iter, ast.Name) and f.iter.id == chk["of"] and
                                                   e.id in _names_in(f.target) for f in ast.walk(tree))
        # inFunction (batch 5, C4): only the conditions inside that function count (the selection belongs in it).
        scope = _function(tree, chk["inFunction"]) if chk.get("inFunction") else tree
        if scope is None:
            return False
        # Batch 5: a chained comparison (11 <= age <= 16) counts as its two halves.
        def pairs(c):
            sides = [c.left] + list(c.comparators)
            return [c] if len(c.ops) == 1 else [ast.Compare(left=sides[k], ops=[c.ops[k]], comparators=[sides[k + 1]]) for k in range(len(c.ops))]
        for t in _tests_of_conditions(scope):
            for c in (p for x in ast.walk(t) if isinstance(x, ast.Compare) for p in pairs(x)):
                if "of" in chk and not any(item_of(s) for s in [c.left] + list(c.comparators)):
                    continue
                if "atLeast" in chk and _tests_at_least(c, chk["atLeast"]):
                    return True
                if "atMost" in chk and _tests_at_most(c, chk["atMost"]):
                    return True
                # eitherWay (batch 6, C5): the test for a value that isn't valid counts too, with the same boundary: for
                # "at least 11", age < 11 (or age <= 10); for "at most 18", age > 18 (or age >= 19).
                if chk.get("eitherWay"):
                    if "atLeast" in chk and _tests_at_most(c, chk["atLeast"] - 1):
                        return True
                    if "atMost" in chk and _tests_at_least(c, chk["atMost"] + 1):
                        return True
        return False
    if rule == "input_not_cast":
        # What the user types is kept as text: an input() stored, and no int()/float() round any input() (B10: a PIN).
        return bool(_input_vars(tree)) and not any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in ("int", "float") and
                                                   n.args and _is_input_call(n.args[0]) for n in ast.walk(tree))
    if rule == "adds_terms":
        # At least `count` values added together (a + b + c), or a total built up in a loop (B12: an average's total).
        def leaves(n):
            return leaves(n.left) + leaves(n.right) if isinstance(n, ast.BinOp) and isinstance(n.op, ast.Add) else 1
        if any(isinstance(n, ast.BinOp) and isinstance(n.op, ast.Add) and leaves(n) >= chk.get("count", 2) for n in ast.walk(tree)):
            return True
        return any(_accumulated(loop) for loop in _loops(tree))
    if rule == "assigns_op":
        # The variable `name` is given a value worked out with `op` and the number `value` (B12: cost = area * 15).
        ops = {"*": ast.Mult, "/": ast.Div, "+": ast.Add, "-": ast.Sub, "//": ast.FloorDiv, "%": ast.Mod, "**": ast.Pow}
        for n in ast.walk(tree):
            if isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == chk["name"] for t in n.targets):
                for b in (x for x in ast.walk(n.value) if isinstance(x, ast.BinOp) and isinstance(x.op, ops[chk["op"]])):
                    if any(_is_constant(s) and _same_value(ast.literal_eval(s), chk["value"]) for s in (b.left, b.right)):
                        return True
        return False
    if rule == "prints_variable":
        # A print() that shows a variable (not only text).
        return any(_names_in(a) for p in _print_calls(tree) for a in p.args)
    if rule == "prints_after_loop":
        # A print() after the last top-level loop, text or a value (B5 Find a player: Found or Not found shown once the
        # search is over); with notInLoop, no print() inside a loop as well.
        body = tree.body
        last = max((i for i, s in enumerate(body) if isinstance(s, (ast.While, ast.For))), default=None)
        if last is None or not any(_print_calls(s) for s in body[last + 1:]):
            return False
        return not (chk.get("notInLoop") and any(_print_calls(loop) for loop in _loops(tree)))
    if rule == "stores_in_array":
        # A value is stored back into an item of the array `name` (B5: prices[i] = prices[i] + 1).
        return any(isinstance(n, (ast.Assign, ast.AugAssign)) and any(isinstance(t, ast.Subscript) and isinstance(t.value, ast.Name) and t.value.id == chk["name"]
                   for t in (n.targets if isinstance(n, ast.Assign) else [n.target])) for n in ast.walk(tree))
    if rule == "indexes_with_counter":
        # B5: the array `name` is indexed by the loop's counter (for i in range(…): name[i], or while i < …: name[i]), or a
        # for-each goes over it (for t in name:) using the item itself. for t in name: name[t] (the item used as an
        # index, ER 2024) doesn't count.
        name = chk["name"]
        def subs(node, ids):
            return any(isinstance(n, ast.Subscript) and isinstance(n.value, ast.Name) and n.value.id == name and
                       isinstance(n.slice, ast.Name) and n.slice.id in ids for n in ast.walk(node))
        for loop in _loops(tree):
            if isinstance(loop, ast.For) and isinstance(loop.iter, ast.Name) and loop.iter.id == name:
                if not subs(loop, _names_in(loop.target)):
                    return True
                continue
            counters = _names_in(loop.target) if isinstance(loop, ast.For) else _names_in(loop.test) - {name}
            if any(subs(s, counters) for s in loop.body):
                return True
        return False
    if rule == "has_loop":
        # withInput: a loop with an input() inside it (B6: total += int(input()) on one line counts).
        return any(_contains_input(n) for n in _loops(tree)) if chk.get("withInput") else bool(_loops(tree))
    if rule == "any":
        return any(_check(c, ctx) for c in chk["checks"])
    if rule == "prints_in_loop":
        # A print() inside a loop that shows a value read from input() (B4: "outputs each score"), judged on the code.
        ivars = set(_input_vars(tree))
        return any(_names_in(p) & ivars for loop in _loops(tree) for s in loop.body for p in _print_calls(s))
    if rule == "range_count":
        # A for loop over range(…) with numbers that runs `count` times (judged on the code, when following through).
        tol = chk.get("tolerance", 0)
        return any(isinstance(n, ast.For) and _range_count(n.iter) is not None and abs(_range_count(n.iter) - chk["count"]) <= tol
                   for n in ast.walk(tree))
    if rule == "counter_used_in_loop":
        # A print inside a loop uses the loop's counter (the for variable, or a variable in the while test).
        for loop in _loops(tree):
            counters = _names_in(loop.target) if isinstance(loop, ast.For) else _names_in(loop.test)
            if any(_names_in(p) & counters for s in loop.body for p in _print_calls(s)):
                return True
        return False
    if rule == "init_before_loop":
        # A total or count set to `value` (0) before a loop that uses it, and not set back to a value inside that loop.
        value = chk.get("value", 0)
        found = set()
        for k, s in enumerate(tree.body):
            if not isinstance(s, (ast.For, ast.While)):
                continue
            used = _names_in(s)
            for prev in tree.body[:k]:
                for name, v in _constant_assigns(prev):
                    if _same_value(v, value) and name in used and not _reset_in(s, name):
                        found.add(name)
        if chk.get("names"):
            return all(n in found for n in chk["names"])
        return len(found) >= chk.get("atLeast", 1)
    if rule == "loops_over":
        # Every item of the array `name` (of `length` items): for x in name, for i in range(len(name)) or range(length)
        # (from 0), or while i < len(name) / length.
        name, length = chk["name"], chk.get("length")

        def is_end(e):
            if isinstance(e, ast.Call) and isinstance(e.func, ast.Name) and e.func.id == "len" and len(e.args) == 1:
                return isinstance(e.args[0], ast.Name) and e.args[0].id == name
            return length is not None and _is_constant(e) and _same_value(ast.literal_eval(e), length)
        for n in ast.walk(tree):
            if isinstance(n, ast.For):
                it = n.iter
                if isinstance(it, ast.Name) and it.id == name:
                    return True
                if isinstance(it, ast.Call) and isinstance(it.func, ast.Name) and it.func.id == "range":
                    a = it.args
                    if len(a) == 1 and is_end(a[0]):
                        return True
                    if len(a) == 2 and _is_constant(a[0]) and _same_value(ast.literal_eval(a[0]), 0) and is_end(a[1]):
                        return True
            if isinstance(n, ast.While):
                for c in (x for x in ast.walk(n.test) if isinstance(x, ast.Compare)):
                    if len(c.ops) == 1 and isinstance(c.ops[0], ast.Lt) and is_end(c.comparators[0]):
                        return True
        return False
    raise ValueError("unknown rule " + rule)


def _check(chk, ctx):
    """One check: its rule, and lost on its own when the answer has a mistake the check names (failIf)."""
    if any(_MISCONCEPTIONS[m](ctx) for m in chk.get("failIf", []) if m in _MISCONCEPTIONS):
        return False
    return _rule(chk["rule"], chk, ctx)


# ---------- Marking ----------

def _given_functions(question):
    """The names of the functions the question's given code defines (batch 3, B9)."""
    try:
        return [n.name for n in ast.walk(ast.parse(question.get("given") or "")) if isinstance(n, ast.FunctionDef)]
    except SyntaxError:
        return []


def _prepare(code, question):
    """Parse (repairing small syntax slips once) and fix missing quotes. Returns (src, tree, notes); tree None = no parse."""
    notes = []
    src = code
    # 1. Parse, repairing small syntax slips once. A variable missing after and/or (x >= 1 and <= 10) is put back
    #    first and noted as its own mistake (the mark point that needs it says so), not as a syntax slip.
    #    An assignment written the wrong way round (input("…") = x) is turned round the same way (note wrong-way-round).
    try:
        tree = ast.parse(src)
    except SyntaxError:
        fixed, mv = _repair_missing_variable(src)
        fixed, ww = _repair_wrong_way(fixed)
        fixed, hq = _repair_half_quote(fixed)
        named = (["missing-variable"] if mv else []) + (["wrong-way-round"] if ww else []) + (["filename-quotes"] if hq else [])
        tree = None
        if named:
            try:
                tree = ast.parse(fixed)
                src = fixed
                notes += named
            except SyntaxError:
                pass
        if tree is None:
            repaired, changed = _repair_syntax(fixed, _given_functions(question))
            try:
                tree = ast.parse(repaired)
                src = repaired
                notes += named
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

    # 3. Batch 4: forms the exam accepts but Python can't run, rewritten for marking with a note and no penalty: ERL's
    #    2D index (marks[i, 2] -> marks[i][2], note erl-index), ERL's random(1, 6) (-> random.randint(1, 6), note
    #    erl-random), and a missing `import random` (put in, note import-added).
    given_tree = None
    try:
        given_tree = ast.parse(question.get("given") or "")
    except SyntaxError:
        pass
    changed = False
    idx = _ErlIndex()
    tree = idx.visit(tree)
    if idx.changed:
        notes.append("erl-index")
        changed = True
    defined = _assigned_names(tree) | {n.name for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)}
    rnd = _ErlRandom(defined)
    tree = rnd.visit(tree)
    if rnd.changed:
        notes.append("erl-random")
        changed = True
    imported = {a.asname or a.name for t in (tree, given_tree) if t is not None for n in ast.walk(t)
                if isinstance(n, (ast.Import, ast.ImportFrom)) for a in n.names}
    if "random" not in imported and "random" not in defined and any(
            isinstance(n, ast.Attribute) and isinstance(n.value, ast.Name) and n.value.id == "random" for n in ast.walk(tree)):
        tree.body.insert(0, ast.Import(names=[ast.alias(name="random")]))
        notes.append("import-added")
        changed = True
    if changed:
        tree = ast.fix_missing_locations(tree)
        src = ast.unparse(tree)
    return src, tree, notes


class _ErlIndex(ast.NodeTransformer):
    """marks[i, 2] (ERL's 2D index) -> marks[i][2]."""
    def __init__(self):
        self.changed = False

    def visit_Subscript(self, node):
        self.generic_visit(node)
        if isinstance(node.slice, ast.Tuple) and len(node.slice.elts) == 2:
            self.changed = True
            inner = ast.Subscript(value=node.value, slice=node.slice.elts[0], ctx=ast.Load())
            return ast.copy_location(ast.Subscript(value=inner, slice=node.slice.elts[1], ctx=node.ctx), node)
        return node


class _ErlRandom(ast.NodeTransformer):
    """random(1, 6) (ERL) -> random.randint(1, 6), unless the answer defines its own random."""
    def __init__(self, defined):
        self.changed = False
        self.defined = defined

    def visit_Call(self, node):
        self.generic_visit(node)
        if isinstance(node.func, ast.Name) and node.func.id == "random" and len(node.args) == 2 and "random" not in self.defined:
            self.changed = True
            node.func = ast.Attribute(value=ast.Name(id="random", ctx=ast.Load()), attr="randint", ctx=ast.Load())
        return node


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


# Text and a number joined with + (B11): Python's TypeError for it, and the helper the rerun uses for every +.
_CONCAT_FAIL = re.compile(r"can only concatenate str \(not \"(int|float)\"\) to str|unsupported operand type\(s\) for \+: '(int|float)' and 'str'")
_ADD_PRELUDE = (
    "def __exam_add(a, b):\n"
    "    if isinstance(a, str) != isinstance(b, str) and isinstance(a, (str, int, float)) and isinstance(b, (str, int, float)):\n"
    "        return str(a) + str(b)\n"
    "    return a + b\n"
)


def _concat_failed(r):
    e = r.get("error")
    return bool(e) and e.get("type") == "TypeError" and bool(_CONCAT_FAIL.search(e.get("message") or ""))


class _AddToConcat(ast.NodeTransformer):
    """Every a + b (and x += b) goes through __exam_add: numbers still add, text and a number join as if str() were
    round the number."""
    def visit_BinOp(self, node):
        self.generic_visit(node)
        if isinstance(node.op, ast.Add):
            return ast.copy_location(ast.Call(func=ast.Name(id="__exam_add", ctx=ast.Load()), args=[node.left, node.right], keywords=[]), node)
        return node

    def visit_AugAssign(self, node):
        self.generic_visit(node)
        if isinstance(node.op, ast.Add) and isinstance(node.target, ast.Name):
            call = ast.Call(func=ast.Name(id="__exam_add", ctx=ast.Load()), args=[ast.Name(id=node.target.id, ctx=ast.Load()), node.value], keywords=[])
            return ast.copy_location(ast.Assign(targets=[ast.Name(id=node.target.id, ctx=ast.Store())], value=call), node)
        return node


class _WriteStr(ast.NodeTransformer):
    """f.write(x) -> f.write(str(x))."""
    def visit_Call(self, node):
        self.generic_visit(node)
        if isinstance(node.func, ast.Attribute) and node.func.attr == "write" and len(node.args) == 1:
            node.args = [ast.Call(func=ast.Name(id="str", ctx=ast.Load()), args=node.args, keywords=[])]
        return node


def _compares_uncast_input(tree):
    """A variable read straight from input() (no int()) is compared (== or !=) with a calculation (a + b), or with a
    variable assigned from one."""
    raw = {t.id for n in ast.walk(tree) if isinstance(n, ast.Assign) and _is_input_call(n.value) for t in n.targets if isinstance(t, ast.Name)}
    calc = {t.id for n in ast.walk(tree) if isinstance(n, ast.Assign) and isinstance(n.value, ast.BinOp) for t in n.targets if isinstance(t, ast.Name)}
    for c in (x for x in ast.walk(tree) if isinstance(x, ast.Compare) and len(x.ops) == 1 and isinstance(x.ops[0], (ast.Eq, ast.NotEq))):
        a, b = c.left, c.comparators[0]
        for p, q in ((a, b), (b, a)):
            if isinstance(p, ast.Name) and p.id in raw and (isinstance(q, ast.BinOp) or (isinstance(q, ast.Name) and q.id in calc)):
                return True
    return False


def _runs_with_int_fallback(src, question, notes, tree=None):
    # 3. Run every test; if missing int() is what breaks it, rerun as if input() were cast (no penalty).
    runs = _run_all(src, question, tree)
    if any(r[0]["error"] and r[0]["error"]["type"] in ("TypeError", "Timeout") for r in runs.values()):
        int_runs = _run_all(src, question, tree, int_mode=True)
        if _errors(int_runs) < _errors(runs):
            runs = int_runs
            notes.append("int")
    # 3. (batch 6, C7) An uncast input compared with a sum (answer == a + b, or with a variable holding one) never
    #    matches, since "7" isn't 7; it doesn't crash, so the rerun above can't see it. The exam ignores casting, so the
    #    answer is rerun as if input() were cast, and kept (note "int") when more tests pass.
    if tree is not None and "int" not in notes and _compares_uncast_input(tree):
        int_runs = _run_all(src, question, tree, int_mode=True)
        tests = {t["id"]: t for t in question.get("tests", [])}
        passed = lambda rs: sum(1 for k, (r, sp) in rs.items() if _test_ok(tests[k], r, sp))
        if passed(int_runs) > passed(runs) and _errors(int_runs) <= _errors(runs):
            runs = int_runs
            notes.append("int")
    # 3a. Content batch 2 (B11): text joined to a number with + and no str() ("Score: " + score). The exam ignores
    #     casting, so the answer is rerun with each + joining text and a number as if str() were there; when that runs
    #     with fewer errors, the marks stand with the note "str-added" (no penalty), as for a missing int().
    # Batch 4 (B13): a number + text (0 + "1.5", adding a table's text values without casting) is a real mistake, not a
    # joined message, so it only counts when the code joins a quoted text with + somewhere (price + " pounds").
    def joining(r):
        m = (r.get("error") or {}).get("message") or ""
        if "can only concatenate str" in m:
            return True
        return any(isinstance(n, ast.BinOp) and isinstance(n.op, ast.Add) and any(
            (isinstance(s, ast.Constant) and isinstance(s.value, str)) or isinstance(s, ast.JoinedStr) for s in (n.left, n.right))
            for n in ast.walk(tree))
    if tree is not None and any(_concat_failed(r[0]) and joining(r[0]) for r in runs.values()):
        t2 = ast.fix_missing_locations(_AddToConcat().visit(copy.deepcopy(tree)))
        ssrc = _ADD_PRELUDE + ast.unparse(t2)
        s_runs = _run_all(ssrc, question, ast.parse(ssrc), int_mode="int" in notes)
        if _errors(s_runs) < _errors(runs):
            runs = s_runs
            notes.append("str-added")
    # 3a2. Decision 42: a number written to a file with no str() (ERL's writeLine takes a number). Casting is ignored.
    if tree is not None and any("write() argument must be str" in ((r[0].get("error") or {}).get("message") or "") for r in runs.values()):
        t2 = ast.fix_missing_locations(_WriteStr().visit(copy.deepcopy(tree)))
        wsrc = ast.unparse(t2)
        w_runs = _run_all(wsrc, question, t2, int_mode="int" in notes)
        if _errors(w_runs) < _errors(runs):
            runs = w_runs
            notes.append("str-added")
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


class _OffByOne(ast.NodeTransformer):
    """A loop over one of the question's arrays that runs one item too far or one short (range(len(x) + 1),
    range(len(x) - 1), range(1, len(x)), while i <= len(x)) is rewritten to go over every item (decision 42)."""
    def __init__(self, arrays):
        self.arrays, self.far, self.short = arrays, False, False

    def _end(self, e, name):
        """e as the array's length plus k (len(name), or the number of items), else None."""
        k = 0
        if isinstance(e, ast.BinOp) and isinstance(e.op, (ast.Add, ast.Sub)) and _is_constant(e.right):
            k = ast.literal_eval(e.right) * (1 if isinstance(e.op, ast.Add) else -1)
            e = e.left
        if isinstance(e, ast.Call) and isinstance(e.func, ast.Name) and e.func.id == "len" and e.args and \
                isinstance(e.args[0], ast.Name) and e.args[0].id == name:
            return k
        if _is_constant(e) and isinstance(ast.literal_eval(e), int):
            return ast.literal_eval(e) + k - self.arrays[name]
        return None

    def _indexed(self, loop, counters):
        return [s.value.id for s in ast.walk(loop) if isinstance(s, ast.Subscript) and isinstance(s.value, ast.Name) and
                s.value.id in self.arrays and isinstance(s.slice, ast.Name) and s.slice.id in counters]

    def _len(self, name):
        return ast.Call(func=ast.Name(id="len", ctx=ast.Load()), args=[ast.Name(id=name, ctx=ast.Load())], keywords=[])

    def visit_For(self, node):
        self.generic_visit(node)
        it = node.iter
        names = self._indexed(node, _names_in(node.target))
        if not (names and isinstance(it, ast.Call) and isinstance(it.func, ast.Name) and it.func.id == "range" and 1 <= len(it.args) <= 2):
            return node
        start = it.args[0] if len(it.args) == 2 else ast.Constant(0)
        k = self._end(it.args[-1], names[0])
        if k is None or not _is_constant(start):
            return node
        lo = ast.literal_eval(start)
        count = self.arrays[names[0]] + k - lo
        # The last index used is one past the end (too far), or one item is never reached (short).
        if (lo, k) in ((0, 1), (1, 1)):
            self.far = True
        elif (lo, k) in ((0, -1), (1, 0)) and count == self.arrays[names[0]] - 1:
            self.short = True
        else:
            return node
        node.iter = ast.Call(func=ast.Name(id="range", ctx=ast.Load()), args=[self._len(names[0])], keywords=[])
        return node

    def visit_While(self, node):
        self.generic_visit(node)
        t = node.test
        if not (isinstance(t, ast.Compare) and len(t.ops) == 1 and isinstance(t.left, ast.Name)):
            return node
        names = self._indexed(node, {t.left.id})
        if not names:
            return node
        k = self._end(t.comparators[0], names[0])
        if k is None:
            return node
        last = k + (0 if isinstance(t.ops[0], ast.LtE) else -1 if isinstance(t.ops[0], ast.Lt) else -99)
        if last == 0:
            self.far = True
        elif last == -2:
            self.short = True
        else:
            return node
        node.test = ast.Compare(left=t.left, ops=[ast.Lt()], comparators=[self._len(names[0])])
        return node


def _array_lengths(question):
    """The lists the question's given code sets up, with how many items each has."""
    ns = {}
    try:
        exec(question.get("given") or "", {}, ns)  # the question's own code, never the student's
    except Exception:
        return {}
    return {k: len(v) for k, v in ns.items() if isinstance(v, list)}


def mark_answer(code, question):
    src, tree, notes = _prepare(code, question)
    if tree is not None and question.get("offByOne"):
        fix = _OffByOne(_array_lengths(question))
        fixed = fix.visit(copy.deepcopy(tree))
        if fix.far or fix.short:
            tree = ast.fix_missing_locations(fixed)
            src = ast.unparse(tree)
            notes += (["off-end"] if fix.far else []) + (["one-short"] if fix.short else [])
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

    # 3b2. Decision 42 (A3): a comparison or output of the student's own totals keeps its mark when it is only wrong
    #      because the totals are: `ownTotals` says how to tell (sensible). The mistake is then in the counting, so it is
    #      the counting mark (`lose`) that goes, unless one of the `counting` marks is lost already.
    by_id = {p["id"]: p for p in points}
    for p, m in zip(points, question["markPoints"]):
        own = m.get("ownTotals")
        if not own or p["awarded"] != 0:
            continue
        ctx["structure_only"] = False
        # Only when a test's expected result really is missing: right totals shown in the wrong place aren't this.
        wrong = any(not _test_ok(ctx["test_by_id"][t], runs[t][0], runs[t][1]) for t in _check_tests(m["check"]))
        if not wrong or not _check(own["sensible"], ctx):
            continue
        p.update({"awarded": 1, "reason": "own-totals"})
        if all(by_id[i]["awarded"] == 1 for i in own["counting"]):
            by_id[own["lose"]].update({"awarded": 0, "reason": "wrong-total"})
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
    # 6. Decision 39 (B15): ERL's writeLine adds the new line, so f.write(name) with no "\n" keeps its marks; where the
    #    question asks for it (newlineNote), the answer gets a note to add "\n" in Python.
    if question.get("newlineNote") and _write_without_newline(tree):
        notes.append("write-newline")
    # 7. Decision 42 (2026 scheme: no marks for closing a file): a file opened and never closed gets a note, no more.
    if question.get("closeNote") and _calls_named(tree, "open") and not _rule("closes_file", {}, ctx):
        notes.append("no-close")
    total = sum(p["awarded"] or 0 for p in points)
    return {"points": points, "total": total, "max": question["marks"], "notes": notes}


def _write_without_newline(tree):
    """A file is written with .write(…) and nothing written has a new line in it ("\\n" in a text or an f-string)."""
    writes = [c for c in ast.walk(tree) if isinstance(c, ast.Call) and isinstance(c.func, ast.Attribute) and c.func.attr == "write"]
    if not writes:
        return False
    has_nl = lambda n: any((isinstance(x, ast.Constant) and isinstance(x.value, str) and "\n" in x.value) for x in ast.walk(n))
    return not any(has_nl(a) for c in writes for a in c.args)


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
