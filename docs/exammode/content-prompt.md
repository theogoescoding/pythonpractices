# Exam Mode content batches

Use this for batches 1–6 in `docs/exammode/exam-mode-content-plan.md`. I'll tell you which batch to build, e.g. "Build content batch 2".

**Read first:**
- `docs/exammode/exam-mode-content-plan.md`: the rules at the top, and the batch's packs
- `docs/exammode/exam-mode-decisions.md`: decisions 3, 4, 5, 21, 23, 27 and 32
- the approved packs so far: their review docs in `docs/exammode/review/` and the changes I asked for in them

**Don't run Supabase commands, deploy or commit, and don't touch CNAME.**

## For each pack in the batch

1. **Write it** to `exam-packs/<id>.json`, following the brief exactly:
   - The rung 5 questions as written, with their mark points.
   - Rungs 1–4 in three variants, built around that block's named mistakes.
   - A different context for every variant, not used in another pack.
   - Plain-language feedback: say what's wrong and exactly what to write.
   - `status: "draft"`.
2. **Test answers:** at least 5 per question:
   - full marks
   - blank
   - one for each named mistake
   - for rung 5, at least one answer that is correct but written differently from the model, e.g. a `while` loop where the model uses `for`, an f-string, `+=`, or `elif` in place of a nested `if`
3. **Run the gate** until it passes. If the marker needs a new rule:
   - make it general, with its own tests
   - keep every earlier pack's agreement where it was
   - tell me what you added
4. **Generate the review doc** `docs/exammode/review/<id>.md`.

## When the batch is done, report

- Each pack: the number of questions and variants, and its marker agreement (mark points agreed / total).
- Any brief question you changed, and why. For example, a mark point the marker can't check, which goes to "check yourself" instead.
- New marker rules, and confirmation that every earlier pack's agreement is unchanged.
- Test results: every test file.
- What I should check: the review docs, plus the judgement calls listed in each.

## After I've read the review docs

I'll send changes, or say "approve <ids>". When I approve a pack:
- set its status to `live`
- re-run the gate
- tell me it's ready to sync

No Supabase changes are needed for content. A content batch needs a site sync and push only, unless you changed the marker. The marker runs in the browser, so that's a site sync too.
