# Exam Mode, prompt EM5: progress, revisiting, mixed sets and warnings

**Start once EM4 is live and at least batch 1 is approved,** so there are several packs to test with. Read `docs/exammode/exam-mode-decisions.md`, especially decisions 1, 10, 11, 14, 16, 19, 21 and 32. Also read `secured.js`, `home.js` and the Exam Mode landing page.

**Don't run Supabase commands, deploy or commit, and don't touch CNAME.** Tell me what to run (`--remote=bkcvigaqhawwaxtxyzec`).

## 1. Passing a rung (decisions 10 and 14)

- A rung is **passed** when the student's first-attempt marks reach **at least 80% across 3 completions** of that rung. For rungs 1–4 a completion is one variant done; for rung 5 it's one full question.
- A completion where "say it simply" was used counts as **half**, so it takes more of them to make 3.
- Paste-flagged completions don't count (decision 16).
- "Rung reached" becomes the highest rung passed. That covers the landing page, the teacher overview, reports and the export. Say "Rung 3 passed", not just "Rung 3".
- A pack is **passed** when rung 5 is passed.
- Show progress on the rung: "2 of 3 done, 85% so far".

## 2. Nudges (decision 10)

- **Starting high:** opening a rung above the first unpassed one shows a nudge: "You haven't passed rung 2 yet. It might help to start there." There's no block; all rungs stay open.
- **Doing badly:** a first attempt under 50% on a rung shows "Try rung N − 1 first" (if there is one), plus a link to the matching Pythons and Ladders level.

## 3. "Not done yet" warning (decision 1)

- Each pack has `pnl` (unit and levels), from its blocks. If the student hasn't reached that level in the main site, the pack page shows: "You haven't done Selection level 9 yet. You can still try this pack." The level name links to it.
- Use the main site's own progress to decide (the level reached in that unit). In local mode use local progress.
- Check the `pnl` map for all 24 packs against `tasks.json`, so each points at the level where the construct is first taught. List any changes for me.

## 4. Secured score and revisiting (decision 21)

Use the main site's rule in `secured.js`, applied to Exam Mode packs, with these changes:
- A pack's "top pass" is a rung 5 full question scored at **80% or more on its first attempt**, with no "say it simply" and no paste flag.
- Two top passes secure the pack at 100%. It then fades 10 points a week, to the floor, with the same floor rule and bands (Secured, Fresh, Fading, Revisit soon).
- One more top pass brings it back to 100%.

**Revisiting:**
- When a pack is under 100%, its card on the landing page says "Revisit", and Continue goes to rung 5.
- The question shown is the student's least-done question in the pool (decision 32), so a revisit is a question they haven't seen recently.

**Teacher overview and reports:** add each pack's secured band, using the same rule. Put it in `secured.js` or a shared Exam Mode module, so the student view and teacher view always agree.

## 5. The landing page

- Two sections:
  - **Blocks:** the 17 block packs, in teaching order (`teachingOrder`)
  - **Putting blocks together:** C1–C8
- **"Next up":** the first pack, in that order, that isn't passed. It's highlighted, with its Continue button.
- Draft packs stay hidden from students (EM4).

## 6. Mixed sets (decisions 11 and 19)

A new **Mixed sets** item in Exam Mode's navigation.

**Setting up a set:**
- The student picks blocks: tick boxes, with "All tier 1" and "All" shortcuts.
- They pick a size: 3, 5 or 8 questions.

**Which questions:**
- Taken from the rung 5 pools of the chosen blocks' live packs, plus combination packs whose blocks are all chosen.
- At least 1 core-combination question each time. C1 counts. If the chosen blocks don't cover C1, add a C1 question anyway and say so.
- Tier 1 blocks come up more often than tier 2, and tier 2 more than tier 3. Use the tiers in `exam-mode.json`.
- The least-done questions come first.

**Answering:**
- No Run, no timer, and no block named until after marking. Each question is marked after it's submitted (decision 11).
- Retry, model answer and Move on, as for full questions (decision 13).
- The end shows the set's score and the blocks each question used.

**What counts:**
- The leaderboard and the student's scores: first attempts, as now.
- Homework with the Exam Mode section: each question is a task.
- The pack's secured score: a top pass counts for the pack the question came from.
- **Not** rung progress. Mixed sets aren't a rung.

**Records:** a `set` field on the attempt, e.g. `"mixed"`, so the teacher view can show mixed-set scores separately. Check whether this needs a migration. If it does, write it as `0022_exam_mixed.sql`, adding things only, and tell me.

## 7. The teacher Exam Mode page

- The overview grid now has 24 packs.
  - Group it like the landing page.
  - Let it scroll sideways on phones.
  - Show "passed", the rung reached and the secured band.
- Add a mixed-set average per student.
- The Preview list (EM4) stays.

## 8. Tests

- Rung pass: 3 completions, 80%, help as half, paste flags left out.
- Secured: the same cases as `secured.js`'s tests, with Exam Mode top passes.
- Mixed set selection: the blocks chosen, at least 1 core combination, tier weighting, least-done first, drafts left out.
- What a mixed set counts towards: leaderboard, homework, secured, not rung progress.
- The P&L warning and both nudges.
- All existing tests pass. Marker agreement unchanged for every pack.

## Done when

- All tests pass.
- In the browser:
  - **A student:** passes a rung after 3 good completions, sees the nudges and the warning, does a mixed set of 5 and sees a revisit due when a test date is moved on.
  - **A teacher:** sees passed rungs, secured bands and mixed-set scores.
- You've told me what to run, and anything that didn't fit the decisions log.

After EM5, Exam Mode is complete. Only content batches are left, if they aren't finished by then.
