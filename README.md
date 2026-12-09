# Pythons and Ladders (prototype)

A browser-based Python practice app for students aged 11–18: KS3, OCR GCSE Computer Science J277 (section 2.2, programming fundamentals, and the searching and sorting algorithms of section 2.1), and A-level (twelve units in the A-level group: programming techniques, then data structures). It has thirty-four units, in this order:

| Unit | Covers | Practice tasks | Placement tasks |
|---|---|---|---|
| Output and sequence | `print`, comments, running a script, order of statements | 51 | 8 |
| Variables and input | assignment, `input()`, casting with `int()` and `str()` | 51 | 8 |
| Data types and casting | integer, real (`float`), Boolean and string; choosing a type; casting with `int()`, `float()`, `str()` and `bool()` | 32 | 8 |
| Maths in Python | `+ - * /`, `//`, `%`, `**`, operator precedence, rounding | 50 | 8 |
| Selection | `if`, `if/else`, `elif`, comparison operators, `and`/`or` | 189 | 8 |
| Condition-controlled loops | `while`: counters, running totals, sentinel values, input validation, menus, endless loops | 40 | 8 |
| Count-controlled loops | `for` and `range()`: steps, the loop variable, counting, nested loops, looping over a string | 40 | 8 |
| Strings | `len()`, indexing, slicing, `upper()`/`lower()`, `find()`, `replace()` and `in` | 32 | 8 |
| Random | `import random`, `random.randint()` and `random.choice()`, dice and coin simulations | 32 | 8 |
| Lists | making a list, indexing, `append()`, `len()`, looping over a list | 32 | 8 |
| Functions, no return value | `def`, calling a function, parameters and arguments, printing from inside a function | 32 | 8 |
| Functions, return values | `return`, using the result of a call, storing it in a variable | 32 | 8 |
| File handling | `with open(...)`, modes `"w"`, `"a"` and `"r"`, `write()`, `read()`, reading line by line, `close()` (predict, fill-in and Parsons tasks only) | 32 | 8 |
| 2D arrays | a list of lists, `grid[row][col]`, `len()` for rows and columns, nested loops | 32 | 8 |
| Validation | presence, length, range, format and type checks, asking again with `while`, a validation function | 50 | 8 |
| Authentication | usernames and passwords against stored ones, failed attempts, three tries, a login function | 30 | 8 |
| Trace tables | following a program line by line and filling in each variable's value and the output (trace table tasks only) | 30 | 8 |
| Linear search | checking each item in turn, a found flag, "not found", the position, counting matches | 41 | – |
| Binary search | a sorted list, the middle index, halving, moving `low` and `high` | 41 | – |
| Bubble sort | comparing pairs, swapping, passes, stopping when no swaps are made | 41 | – |
| Insertion sort | keeping the key, shifting bigger items, inserting into the sorted part | 41 | – |
| Merge sort | splitting in half, merging sorted lists, the leftovers (no recursion and no write tasks) | 41 | – |
| Recursion | a function that calls itself, base cases, recursion on numbers, lists and strings, values returned through the calls, loop versus recursion | 27 | 8 |
| Scope and parameters | local and global variables, `global`, passing numbers, strings and lists in, returning new values, mutable and immutable | 27 | 8 |
| Object-oriented programming: classes and objects | `class`, `__init__`, `self`, attributes, several objects in a list, the class versus an object | 26 | 8 |
| Object-oriented programming: methods | methods that read and change attributes, methods that return values, calls on several objects, a method without its brackets | 26 | 8 |
| Object-oriented programming: encapsulation | private attributes (`_name`), getters and setters, setters that check a value (as in Validation) | 26 | 8 |
| Object-oriented programming: inheritance and polymorphism | subclasses, `super()` in `__init__`, overriding, the same method called on different objects | 26 | 8 |
| Debugging | error messages (line and type), where a value first goes wrong, fixing one bug or several | 26 | 8 |
| Records and tuples | a tuple as a record, reading a field by index, unpacking, a tuple can't be changed (make a new one), lists of records | 26 | 8 |
| Stacks and queues | push, pop and peek (last in, first out), join and leave a queue (first in, first out), checking for empty, stack and queue classes, array stacks and circular queues with pointers | 26 | 8 |
| Linked lists | nodes with `data` and `next`, going along from `head` to `None`, adding at the front, after a node or at the end, deleting a node, searching | 26 | 8 |
| Hash tables | the hash `key % size`, storing keys, collisions, linear probing that wraps round, searching, hashing a word with `ord()` (lists only, no dictionaries) | 26 | 8 |
| 3D arrays | `cube[layer][row][col]`, the length of each level, three nested loops, building one whose rows are separate lists, totals and highest values | 26 | 8 |

The five searching and sorting units have no placement test: every student starts them at level 1. The twelve A-level units have a placement test, as the earlier units do.

On top of the task bank, `templates.json` holds 1434 task templates with randomised values: one made from every practice task (1191), plus 60 single-unit, 115 combined and 68 "Write from scratch" templates. A student never gets a task they have already passed: once the bank tasks at their level run out, they get new variants made from the templates.

- **Each unit has its own level (1–10) for each student.** Levels are about support, not topic: every unit runs from predicting the output (level 1) up to writing an extended program (level 10).
- **A placement test** finds each student's starting level the first time they open a unit.
- **Every failed attempt is classified automatically** (syntax error, wrong output, …) and matched against known **misconceptions**, so the teacher view can show who needs which workshop. The student sees the misconception's explanation and one thing to try next.
- **"Show me how"** offers a worked example after 2 failed attempts on the same task (before that the button is greyed out, with a tooltip).
- **An explainer** (the A-level units) names the idea behind a task in one sentence, once it is passed or straight after the second wrong check. See [The explainer](#the-explainer).
- **Every task shows its expected output** in a box, from one example test. The other tests are hidden.
- **Class assignments** (backend mode): a teacher sets tasks for a class, as practice only. See [Class assignments](#class-assignments-backend-mode).
- **A Task browser** in the teacher view shows any task's question, expected output, tests and model solution.
- **Student code runs in the browser.** It uses [Pyodide](https://pyodide.org) inside a Web Worker. A run is stopped after 5 seconds, so infinite loops can't freeze the page.
- **Two storage modes.** In **local mode** (the default) nothing leaves the browser: there is no backend or analytics, and names, progress and attempts are stored in `localStorage`. In **backend mode** (see [Backend mode](#backend-mode-supabase)) students join a class and their work is saved to a Supabase database, so they can carry on from any computer and the teacher sees the whole class. There are no analytics in either mode.

## Running it locally

The app must be served over HTTP. Opening `index.html` or `app.html` by double-clicking it won't work, because browsers block `fetch()` and Web Workers on `file://` pages.

From this folder:

```
python -m http.server 8000
```

Then open:


- Student app: http://localhost:8000/
- Teacher view: http://localhost:8000/teacher.html (pages: `#classes`, `#students`, `#assignments`, `#reports`, `#tasks`, `#settings`)
- A student's progress summary: http://localhost:8000/progress.html
- Endless mode: http://localhost:8000/endless.html

Any static web server works. The first visit downloads Pyodide (about 14 MB unpacked, much less over the wire) and the CodeMirror editor (about 190 KB) from the site itself (see [Hosted files](#hosted-files)). After that, the browser loads them from its cache.

## Hosted files

Python, the code editor and the teacher sign-in library are served by the site itself, so a school web filter that blocks `cdn.jsdelivr.net` doesn't stop anything. The CDN is only the fallback, used when the local copy fails to load. Supabase can't be hosted here: backend mode still needs `supabase.co`.

| What | Pinned version | Here | Loaded by | Fallback |
|---|---|---|---|---|
| Pyodide (Python in the browser) | 0.26.4 | `pyodide/`: `pyodide.js`, `pyodide.asm.js`, `pyodide.asm.wasm`, `python_stdlib.zip`, `pyodide-lock.json` | `worker.js` (the path is built from the worker's own address, so it works on any domain) | `PYODIDE_CDN_URL` in `worker.js` |
| CodeMirror | 5.65.16 | `vendor/codemirror/`: `codemirror.min.css`, `codemirror.min.js`, `python.min.js`, `matchbrackets.min.js` | `practice.html`, `exam.html` | `editor-fallback.js`, and the stylesheet's `onerror` |
| supabase-js | 2.49.4 (UMD build) | `vendor/supabase/supabase.min.js` | `teacher-backend.js` | the second address in `SUPABASE_JS` |

Those five Pyodide files are all `loadPyodide` fetches: no `loadPackage` is used, and `harness.py` and `exam_marker.py` import only the standard library. If a program ever needs a package, its wheel has to be added to `pyodide/` too.

**To update one:** download the new version's files from the same package (npm `pyodide@X`, `codemirror@X`, `@supabase/supabase-js@X`), replace the files, and change the version in the loader's CDN address (and for supabase-js, `SUPABASE_JS_SRI` in `teacher-backend.js`: the `sha384` of the new file). `pyodide/` and `vendor/` have a `.gitattributes` with `* -text`, so Git never changes their line endings (which would break the integrity check). Then test with the CDN blocked (Chrome: `--host-resolver-rules="MAP cdn.jsdelivr.net 0.0.0.0"`): Run on a practice task, mark an exam level 5 question, open the teacher view. Browsers can keep the old files for 10 minutes after a publish.

## The site's address

The site is at **https://pythonsandladders.uk**: GitHub Pages with a custom domain (DNS on Cloudflare, HTTPS enforced), served from the root. The old address, https://theogoescoding.github.io/pythonpractices/, redirects to it (GitHub Pages keeps the rest of the path, so old links to a page still work). Every link, fetch and script path in the site is relative, so nothing depends on the address or on a `/pythonpractices/` folder.

- **The `CNAME` file must stay.** The published repository (`pythonpractices/`) has a file called `CNAME` containing `pythonsandladders.uk`. GitHub Pages reads it to serve the custom domain: deleting or emptying it takes the site off its domain. It exists only in the published repository, not in this workspace, so a sync must copy only the files that changed and never mirror the workspace onto `pythonpractices/` (for example `robocopy /MIR` or `/PURGE`, which would delete it).
- **Where the address appears:** on the class code cards (`SITE_ADDRESS` in `class-card.js`, shown as `pythonsandladders.uk`), and in the Edge Functions' allowed origins (`supabase/functions/_shared/origins.js`). Teacher sign-up's confirmation email links back to the page the teacher signed up on, (`emailRedirectTo` in `teacher-backend.js`: `https://pythonsandladders.uk/teacher.html`), so the hosted project's Auth settings must allow it: **Site URL** `https://pythonsandladders.uk`, **Redirect URLs** `https://pythonsandladders.uk/teacher.html` and `https://www.pythonsandladders.uk/teacher.html` (Supabase dashboard → Authentication → URL Configuration). A redirect that isn't listed falls back to the Site URL. Nothing else uses a redirect: sign-in is by password, there is no password-reset email, and students never use Supabase Auth. The local stack's `supabase/config.toml` stays on `http://localhost:8000`.
- **A new address is a new browser origin.** Anything a browser saved for the old address (local-mode progress, a student's or teacher's sign-in, display settings, the tutorial and tour "seen" flags, Exam Mode work) isn't seen at the new one. In backend mode the progress is on the server, so students and teachers only need to sign in again.

## Backend mode (Supabase)

The pages stay static files (GitHub Pages). With `config.js` setting `BACKEND_ENABLED: true`, they use a Supabase project instead of keeping everything in one browser:

- **Teachers** sign up with an email and password (the email must be confirmed), create classes, and see only their own classes. Each class has a 6-character class code and an end date (31 August at the end of the school year). On that date the class and all its data are deleted.
- **Students** are not Supabase users. A new student joins with the class code and a nickname (2–20 letters or numbers, checked against `backend/nickname-filter.json`) and is shown an **8-digit code and a 4-digit PIN** once. A returning student signs in with them on any computer. Five wrong PINs in a row lock the account for 15 minutes.
  - PINs are stored as PBKDF2-SHA256 hashes (50,000 iterations, built into the function runtime). They used to be bcrypt (bcryptjs), but that was pure JavaScript and about 6 times slower: a class of 30 signing in at once on the test project made some requests hit the function's limit (status 546). A PIN hashed the old way still works and is re-hashed at the student's next correct sign-in. A 4-digit PIN has only 10,000 values, so the real protection is that the hash is never readable and the 5-try lock.
  - If the server answers a sign-in with a 5xx (for example 546 when it is briefly overloaded), the app tries again up to twice, after a short random pause. Joining a class is never retried, because a join that failed after the student was made would come back as a taken nickname.
- **Saving:** `Store` (store.js) keeps its synchronous API. Its localStorage keys become a cache of the signed-in student's data, filled when a page opens. Every write also goes into an outbox, which `backend.js` sends 1.5 seconds after it changes and then retries until it arrives. Work done offline is kept and sent later. On a shared computer, the next student signing in removes the last student's cached data, but anything they hadn't sent yet is still sent, with their own token.
- **Teacher view:** sign-in, classes, the class code and end date, classes ending within 30 days, "Show codes" (logged), "Reset PIN", "Reset placement", deleting a student or a class, "Import full export", sharing a class with other teachers, and a note on what is kept and for how long. The class's data is turned into the same object local mode uses, so the Students page, Reports and every export are the same.

### Sharing a class (migration 0016)

A class can have more than one teacher. Its owner (the teacher who made it, `classes.teacher_id`) adds a co-teacher on the Classes page, in the **Teachers** panel, by typing that teacher's email. The other teacher must already have a teacher account; if not, the panel says "No teacher account with that email." The class then appears in the co-teacher's own class list as "Shared with you by" the owner.

- **Every teacher on the class** can do everything with it: see and export all student data, reset PINs, rename and remove students, set and delete assignments, see the leaderboards (All my classes includes shared classes), reset placements, and change the class's name and stage.
- **The owner only** adds and removes co-teachers, and deletes the class. The owner can't be removed. A co-teacher sees the list of teachers, without Add or Remove, and no Delete class section.
- A class can have any number of teachers, and a teacher can be on any number of classes. Students are not affected: the class code and joining stay the same.
- **How:** `class_teachers` has one row per teacher on a class (the owner too: existing classes were backfilled, and a trigger adds the owner of every new class). Every row-level security policy that checked `classes.teacher_id = auth.uid()` now also accepts a `class_teachers` row (through `private.is_class_teacher`, `private.my_class_ids` and `private.my_student_ids`), except creating and deleting a class. Teachers can only read `class_teachers`; adding and removing go through teacher-api (`add_co_teacher`, `remove_co_teacher`, `list_co_teachers`), whose rules are in `supabase/functions/_shared/class-sharing.js`.
- Local mode has no accounts, so there is no Teachers panel.
- **Retention:** program code and output are cleared after 30 days (the hash, category, details and matches stay); classes are deleted after their end date. Both run nightly with pg_cron.

### How it fits together

| Part | Where |
|---|---|
| Tables, row-level security, server functions, nightly jobs | `supabase/migrations/0001_schema.sql` … `0004_retention.sql` |
| Class assignments: the `assignments` table, its row-level security, `attempts.assignment_id` | `supabase/migrations/0005_assignments.sql` |
| The Data types and casting unit (`data-types`) in every table's unit check | `supabase/migrations/0006_data_types_unit.sql` |
| The Strings, Random and Lists units (`strings`, `random`, `lists`) in every table's unit check | `supabase/migrations/0007_strings_random_lists_units.sql` |
| The two functions units, File handling and 2D arrays (`functions-basic`, `functions-return`, `file-handling`, `arrays-2d`) in every table's unit check | `supabase/migrations/0008_functions_file_arrays_units.sql` |
| The Validation and Authentication units (`validation`, `authentication`) in every table's unit check | `supabase/migrations/0009_validation_authentication_units.sql` |
| Trace tables and the five searching and sorting units (`trace-tables`, `linear-search`, `binary-search`, `bubble-sort`, `insertion-sort`, `merge-sort`) in every table's unit check, and the task types `trace` and `partial-parsons` in `attempts.task_type` | `supabase/migrations/0010_searching_sorting_trace_units.sql` |
| The seven A-level programming techniques units (`recursion`, `scope-parameters`, `oop-classes`, `oop-methods`, `oop-encapsulation`, `oop-inheritance`, `debugging`) in every table's unit check (the explainer is content only and needs no column) | `supabase/migrations/0011_a_level_programming_techniques_units.sql` |
| The five A-level data structures units (`records-tuples`, `stacks-queues`, `linked-lists`, `hash-tables`, `arrays-3d`) in every table's unit check | `supabase/migrations/0012_a_level_data_structures_units.sql` |
| A class's stage (`classes.stage`: `ks3`, `gcse` or `a-level`; existing classes become `gcse`) | `supabase/migrations/0013_class_stage.sql` |
| `join-class`, `resume` (no sign-in, 300 requests per IP per 10 minutes) | `supabase/functions/join-class/`, `resume/` |
| `student-api` (student session token): get/save progress (with the class's open assignments and homework, and whether Exam Mode is on), get assignments, the student's homework, add attempts and events (paste flags and Exam Mode's two events too; after a pass or a flag the homework count comes back), Exam Mode's attempts (`add_exam_attempts`, which sends the homework count back, and `get_exam_progress`), the class's Exam leaderboard (`exam_leaderboard`), mark passed, change my nickname, the class leaderboard, delete my progress | `supabase/functions/student-api/` |
| Sharing a class: `class_teachers`, the policies that let a co-teacher use a class as its owner does, and two service-role functions (`teacher_by_email`, `class_teacher_list`) | `supabase/migrations/0016_class_sharing.sql` |
| Certificates: one row per student per block, read by the student's teachers, written only by teacher-api | `supabase/migrations/0017_certificates.sql` |
| Homework: `homework` (read, added and deleted by teachers on the class) and `homework_progress` (read by them, written only by the server), and the `paste_flag` event type (`f-` ids, a task id) | `supabase/migrations/0018_homework.sql` |
| Paste flag details: `events.paste_phase`, `paste_lines` and `paste_homework_id` (null unless the row is a paste flag; the homework must be the student's own class's) | `supabase/migrations/0019_paste_flag_details.sql` |
| The Debugging (GCSE) unit (`debugging-gcse`) in every table's unit check | `supabase/migrations/0020_debugging_gcse_unit.sql` |
| Exam Mode (EM2): `exam_attempts` (written only by student-api, read by teachers on the class), `classes.exam_mode` with `public.exam_mode_effective`, the `exam_model_seen` and `exam_tutorial_seen` events (`x-` ids, no unit), the model-answer trigger, and Exam Mode code in the nightly 30-day clear | `supabase/migrations/0021_exam_mode.sql` |
| Exam Mode progress and mixed sets (EM5): `exam_attempts.visit_id` (which time through, for passing rungs) and `set_kind` ('mixed', full questions only). Adds only | `supabase/migrations/0022_exam_mixed.sql` |
| "Something wrong with this question?": `exam_reports` (one row per report; teachers on the class read it; 5 a student a day). Adds only | `supabase/migrations/0023_exam_reports.sql` |
| `teacher-api` (teacher's Supabase sign-in): reveal codes, reset PIN, reset placement, rename a student, the class's leaderboards and All my classes, add, remove and list a class's teachers, certificates, homework (list, create, delete, report), a student's Progress summary (`student_progress_summary`), the class's large paste flags (`paste_flags_for_class`), the class's recent failed checks for Needs review (`review_candidates_for_class`), Exam Mode (`set_exam_mode`, `exam_overview`, `exam_student_detail`, `exam_reports`, `exam_report_done`), import | `supabase/functions/teacher-api/` |
| Shared function code: CORS, crypto, nickname filter, row checks, points and leaderboards (`points.ts`, which loads `curriculum.js` and `secured.js` themselves, with `points-server.js` doing the work), class sharing (`class-sharing.js`), certificates (`certificates-server.js`), homework (`homework-server.js`, with `homework.js`) and Exam Mode (`exam-server.js`, with `exam.js` and `exam-mode.json`), plain scripts the Node tests run too | `supabase/functions/_shared/` |
| Student side | `backend.js`, with `backend-rows.js` (local records ⇄ table rows) |
| Teacher side | `teacher-backend.js`, with `backend-import.js` (reading a full export) |

Table and column names, and their values, are the full export's (for example `unit`, `student_code`, `result` = `skipped`, `record_type` = `placement_result`), so a row maps straight to an export row. `progress.state` holds a unit's whole saved state unchanged (`unit` = `endless` for Endless mode); `level`, `placement` and `completed` are read from it by the database. JSON columns are `json`, not `jsonb`, so they come back with their keys in the same order.

Anonymous users can't read or write any table. Teachers read their own classes directly, under row-level security, but can't see `pin_hash`, `login_lookup` or `login_code_enc`. Students never touch the tables: every student request goes through an Edge Function that checks their token.

### Setting it up locally

You need Docker Desktop and Node 18+.

```
npx supabase start
npx supabase functions serve --env-file <secrets file outside this folder>
```

See `docs/SECRETS.md` for making the secrets file. `config.js` (committed) points at the trial project (`bkcvigaqhawwaxtxyzec`). To use the local stack instead, change it on your computer only, without committing: set `BACKEND_ENABLED: true`, `SUPABASE_URL: "http://127.0.0.1:54321"` and the anon key from `npx supabase status`, and serve the folder on port 8000 as above. Confirmation emails go to the local Mailpit inbox (http://127.0.0.1:54324). With `BACKEND_ENABLED: false` the app is in local mode.

### Class assignments (backend mode)

A teacher can set a group of tasks for a whole class: a title, a short description, and any bank tasks, in order (predict, Parsons, fill in the blanks and write; not placement tasks).

- **Students** see each open assignment as a card at the top of their home page, above the unit cards, under the heading "Assignments" ("From your teacher" until 2026-11, review finding N8). Opening it shows the tasks one at a time, with the list down the side. They can go to any task in any order.
- **Practice only.** Nothing in the student's progress changes:
  - no score or pass count
  - no change to their level, streaks, passed tasks, skill states, hint counts or progress
  - unlimited tries, including on predict tasks: a wrong choice doesn't show the answer, so they can choose again
  - hints are free, with no count shown, and never move them down
  - "Show me how" is there on every task from the start, after any number of fails
  - **Reset this task** works as it does in practice
- **Recorded.** Every Check press and every use of "Show me how" goes into the same attempt log as practice, with `phase` = `assignment` and the assignment's id (`assignment_id`). The student's level is noted but never changed. Which task is open, the answers so far and the ✓ marks are kept in that browser only.
- **"Assignment complete" screen.** When the student passes the last task still needed (every task in the assignment has a pass, the same ✓ marks the home page counts), a dialog shows their breakdown, worked out from that browser's saved assignment work (nothing new is saved):
  - "8 of 8 tasks passed", the hints used and the attempts (Check presses), added up over the tasks
  - a grade, shown as a band: the percentage of tasks passed less `ASSIGNMENT_HINT_PENALTY` (2) points a hint, never below 0; `ASSIGNMENT_WELL_DONE_FROM` (80) or more **Well done**, `ASSIGNMENT_GETTING_THERE_FROM` (50) to 79 **Getting there**, under 50 **Keep practising** (all three numbers at the top of `app.js`). Attempts don't count.
  - **Go to this unit** (the unit of more than half of the tasks; with a tie or no majority this button isn't there) and **Back to units**. Neither is the default; the heading takes focus, Tab stays inside, Esc does the same as Back to units, and focus goes back to the task when it closes. It uses the same dialog code as the "Unit secured at 100%" pop-up.
  - Shown once, after the pass that completes the assignment: not on a reload, not for an assignment that was already complete, and never in practice, placement or teacher practice. The teacher view shows no grade.
- **Teacher view → Assignments**: a list of the class's assignments, with a button to create one. For each assignment it shows:
  - which tasks have been tried, and by how many students
  - how many passed each task, the failed checks, the uses of "Show me how", the most common failure and the top misconception
  - the tasks students struggled with most (most students who tried without passing it yet, then most fails per student)
  
  The teacher can **change** an assignment (title, description, tasks) or **close** it. Students see only open ones. A closed one can be opened again, and its attempts are kept.

  **Delete** removes an assignment for good. It asks on the page first ("Delete this assignment? Yes, delete / Cancel", never a browser dialog), and Cancel changes nothing. Only the assignment row is deleted: tasks, student progress and the attempt log stay. Attempts made on it keep `phase` = `assignment` but lose their `assignment_id` (the database sets it to empty), so they no longer count in an assignment's summary. Students stop seeing it the next time their app loads its assignments. Work done offline on a deleted assignment and sent afterwards is refused by `student-api` (it names an assignment the class no longer has).
- **Storage:** the `assignments` table (migration 0005). Under row-level security only the class's teacher can read, add, change or delete its assignments. Students never read the table: `student-api` sends them the open assignments of their own class. An attempt may name only an assignment of the student's own class, which both `student-api` and a database trigger check. Assignments are deleted with their class.
- In local mode there are no assignments (the Assignments page says so), because students must see them on their own computers.

### Importing a full export

"Import a full export" (its own closed section on the Classes page) takes a `python-practice-full-data-*.csv` made in local mode. It lists every student in the file. Names are only trimmed: any that break the nickname rules, are blocked, or appear twice in the file must be renamed by the teacher, and nothing is saved until they all pass. A name already in the class adds its rows to that student. New students get a code and PIN, shown once.

It rebuilds each unit's level (the last level change, or the last attempt), the highest level, placement, passed tasks (by fingerprint, or task id when the export has none), units completed, level 10 passed and the buttons used. Old task ids are renamed with `former_ids` (for example `loops-L5a` → `while-L5a`, `sel-L10d` → `logic-L10b`); old skill names are renamed when the student next opens the unit. Assignment rows (`phase` = `assignment`) are imported without their `assignment_id`, and never rebuild a level or a passed task. It can't rebuild streaks, the fast-move-up run, a recovery ceiling, skill states, the per-task log and history, the task in progress or Endless mode choices. Code older than 30 days arrives already cleared. Importing the same file twice adds nothing (rows are matched on student, task, time and record type).

## Display: themes and reading overlay

The top bar of every page has:

- **A−/A+** to change the text size.
- **Theme:** Light, Dark or High contrast. On a first visit the app follows the computer's dark-mode setting. After that, the student's choice is remembered.
- **Overlay:** a translucent coloured layer over the whole page, for students who read more easily through a tint.
  - Tints: cream, pale blue, pale green, pale pink or grey, or off.
  - Strength: a slider from 5% to 60%.
  - It doesn't change any colours underneath, and it never blocks clicks or keyboard focus (`pointer-events: none`).
  - It sits over the theme, so a strong overlay lowers contrast. That trade-off is the student's choice.

Every colour comes from CSS variables, defined once per theme at the top of `styles.css`. The test script checks that each theme meets WCAG AA (4.5:1) for every text and background pair the app uses. It also fails if a hard-coded colour appears anywhere else in `styles.css`. Settings are saved in `localStorage` under `pySelectionPractice.settings.v1`.

## Code editor

Write tasks use [CodeMirror 5](https://codemirror.net/5/) (5.65.16, served from `vendor/codemirror/`, see [Hosted files](#hosted-files)) with the Python mode:

- line numbers, syntax highlighting in the theme's colours, and highlighting of matching brackets
- **Tab** inserts 4 spaces; **Shift+Tab** removes a level
- **Enter** indents in two cases only: after a line ending in a colon, one level (4 spaces) more than that line; after an indented line, the same indent. After any other line it adds a plain new line. CodeMirror's own Python indenting (`smartIndent`, and `electricChars`, which moved `else:` as it was typed) is off. The plain text box (if CodeMirror can't load) does the same (`enterIndent` in `app.js`).
- **Esc then Tab** (or Shift+Tab) leaves the editor; **Ctrl+Enter** checks the answer
- the draft is saved as the student types, as before
- **The starter comment** on a write-from-scratch task (a starter that is only comments, such as `# Write your program here`) goes on the first click or focus in the editor, if nothing has been typed yet. Pressing **Start task** puts the cursor in the editor, so on a practice task it goes then. The empty draft is saved, so it doesn't come back on the next visit. Code the student has typed is never changed. If a saved answer still begins with the comment, its lines are left blank in the code that is run and checked (`codeToRun`), so error line numbers still match the editor. A new copy of the task, or **Reset this task**, starts from the starter again.

If CodeMirror can't be loaded, the page falls back to the plain text editor, which has the same Tab, Enter and Esc behaviour. Fill-in-the-blanks and Parsons tasks don't use the editor.

## Students and units

- **Home page (`index.html`).** The first page every visitor sees. It shows the logo (`assets/logo/`) and the tagline "Climb through the units of Python programming, one rung at a time, with practice that adapts to you.", with **New student** and **Returning student** on the left and **New teacher** and **Returning teacher** on the right. On narrow screens it stacks as logo, student buttons, then teacher buttons.
  - The buttons only open the existing screens: `app.html#join` (join a class), `app.html#signin` (code and PIN), `teacher.html#signup` and `teacher.html#signin`. The home page has no sign-in code of its own. In local mode both student buttons open the name screen.
  - **It opens in the Dark theme** (with the dark logo) unless the visitor has chosen a theme. That default isn't saved, so the other pages still follow the system setting until the visitor picks a theme, which then applies everywhere.
- **The student view is `app.html`** (it used to be `index.html`). Its header shows the wordmark logo (the dark version in the Dark and High contrast themes), which links to the home page. Every page's tab icon is `assets/logo/icon-light.png`. Once signed in, a student's pages never link to the teacher view; only the home page does.
- **Name first.** On a student's first visit they are asked for their name (at least one character) before anything else. A stable student id is generated once and stored with the name.
- **"Not you? Switch student"** in the top bar ("Not you? Change name" until 2026-11, review finding N14) lists the students already saved in this browser, or lets a new student enter their name. Each name gets its own id, so two students called Sam don't share progress.
- **Unit menu.** `app.html` shows a card for each unit, with its description, number of tasks and the student's level, under five headings (`UNIT_GROUPS` in `curriculum.js`): **Programming fundamentals** (Output to Count-controlled loops), **Advanced programming** (Strings to 2D arrays), **Validation** (Validation, Authentication and Trace tables), **Searching and sorting** and **A-level**. A group can split its units into subsections (`subsections`), each under its own heading: the A-level group has two, **Programming techniques** (Recursion, Scope and parameters, the four object-oriented programming units, then Debugging) and **Data structures** (Records and tuples, Stacks and queues, Linked lists, Hash tables, then 3D arrays), and their unit cards' headings are one level lower (`h5`). A group with no units isn't shown. Within a group the units keep the order of `UNITS`. Each heading is a button that collapses or expands its group; groups start expanded, and a collapsed group is remembered on that device (`localStorage`, ignored if storage is blocked). Unit ids and saved progress don't depend on the groups. Units with no tasks in `tasks.json` are greyed out as "Coming soon". Clicking a card opens `practice.html?unit=<id>`.
- **Progress is stored per student, per unit.**

### No test mode

There used to be a `?test=1` starting-level control on the student's home page (Set level, Mark unit completed). It has been removed: a student can't set their own level or mark a unit completed, and `?test=1` does nothing on any student page. Every new unit starts with the placement test. Level changes made with it in the past are still shown in the teacher view and the exports, with their reasons `test-mode` ("Set by the teacher in test mode") and `test-mode-completed`.

## Placement test

The first time a student opens a unit, they take a short placement test before practising. It starts with: "Quick check to find your starting point. Don't worry if it's tricky."

- **Always 4 tasks** (`PLACEMENT_TASKS`), starting at level 2. The levels are 2, 5, 7 and 9 (`PLACEMENT_LEVELS`), in that order: in most units predict, Parsons, fill in the blanks (or write) and write.
- **A pass moves on a level; a fail gets a similar task.** A task is failed after 2 wrong checks (`PLACEMENT_ATTEMPTS`), or skipped. The next task is then another of the same kind at the same level (a failed predict gets another predict, a failed Parsons another Parsons), instead of the next level. In A-level units Parsons and partial-Parsons count as one kind. The student is told: "That one was tricky – that's fine. You'll get a similar task next.", and the next question says "This is a similar question to the last one."
- **No writing task after a failed predict.** With 4 tasks, the writing level is reached only by passing all four; where level 7 is already a writing task (Validation, Authentication, some A-level units), a student who failed the predict gets that level's other, non-writing task (A-level: the trace task) or, if there is none, another predict.
- **Where the retries come from.** Each level has 2 placement tasks. A retry of a kind whose placement tasks at that level have been given takes a practice task of that kind and level in the unit. No task is given twice in one placement, and the tasks of the student's last placement (before a teacher reset) are avoided where there's a choice. A practice task used like this changes nothing in practice: it isn't marked passed, its practice log and failed-check count aren't touched, and the student can meet it later in practice.
- **Up to 2 attempts on each.** On a predict task, a wrong first choice gets "Not quite – you have one more try" without showing the answer. Hints are allowed and counted. A student can also skip a question, which counts as not passed.
- **Starting level** = the level of the highest placement task passed, with no cap, or 1 if none was passed. Predict (pass), Parsons (fail), Parsons (pass), fill in the blanks (fail) starts at 5. Passing the level 9 task starts at 9. Failing everything starts at 1.
- Placement attempts don't count towards the adaptive rule (streaks) or the secured score (their phase is `placement`), but they are recorded, classified and matched like any other attempt.
- The result is shown once on the first practice task, with the questions passed and the start level ("Quick check done – thank you! You passed questions 1 and 3 of 4. You'll start at Level 5 …"). Then it's straight into practice. It is stored as before (`placement`: status, taskIds of the 4 tasks given, step, results, startLevel, used, finishedAt), so the teacher view and the exports read it unchanged.
- **Taken once per unit.** A student resetting their own progress keeps their placement result and goes back to their placement starting level.
- **Teacher reset:** on the teacher view, open the student (select their name on the Students page), choose a unit and press **Reset placement**. The student takes it once more the next time they open the unit. Tasks they've already had are avoided, so they get different ones. The reset is logged.
- Placement tasks are tagged `placement` in `tasks.json` and are never used in normal practice. There are at least 2 per placement level per unit (192 in total). After a teacher reset, the tasks already given are avoided where there's a choice (a retry takes an unused practice task before repeating one).
- Students who started a unit before placement existed don't take it ("Started before placement" in the teacher view).

## "This is too easy" and "This is way too hard"

Both buttons are shown below the hints on every practice task in a unit. They're not shown in placement or Endless mode.

- **This is too easy** moves the student up `BUTTON_JUMP_LEVELS` (1) level straight away. **This is way too hard** moves them down 1 level, never below 1.
- The current task is set aside (neither a pass nor a fail) and the next task is at the new level, with a short message such as "Great – let's try Level 6." or "No problem – let's try Level 4."
- Each can be used **once per unit**. After use it's greyed out with "Used for this unit". At Level 10 (or Level 1) the button that can't move is greyed out but not used up.
- The adaptive rule isn't changed. A button resets the unit's pass and fail streaks (and any recovery ceiling), so the normal rule carries on from the new level. The teacher's "fails in a row" count isn't reset.
- Each use is logged with the time, student, unit, task id, button, level before and level after. It also appears in the level-change log.

## "Show me how"

- **When:** the **Show me how** button is there from the start of the task, greyed out. After the 2nd failed attempt on the same task (`SHOW_HOW_AFTER_FAILS`) it works, and it stays available after every later failure. Failed attempts are counted per task, per student, per unit, and the count is kept across visits (for a template variant, per fingerprint). It is not offered in placement (no button), and in an assignment it works from the start.
- **Greyed out:** it uses `aria-disabled`, not `disabled`, so it can still be reached with Tab. A click does nothing but show the tooltip **"Available after two wrong attempts"**, which also shows on mouse hover, on keyboard focus and, on a phone, for 4 seconds after a tap (Esc hides it). A screen reader hears it as the button's description. The tooltip stays on screen on a phone (`tipLeft` in `app.js`). Passing the task leaves a greyed button greyed; a working button is hidden once the task is passed, as before.
- **What it shows:** a worked example on a similar problem in a different context (a zoo, a bakery, a cinema…), what it prints, the key idea, and then the key step for this task (the task's last hint).
- **Where the examples come from:** every practice task has a `worked_example` field (`problem`, `code`, `inputs`, `output`, `key_idea`), copied from `tools/worked-examples.js` for the task's unit and first skill by `node tools/add-worked-examples.js`, which also works out the output by running the code. The same tool gives every non-derived template (hand-written, combined and write-from-scratch: 243) a `worked_example` in `templates.json`, chosen by the same rule from the template's own unit, type and skills: a combined template uses the unit of its first skill, and a write-from-scratch template counts as a write task. So a variant of `sel-t8` ("is it a multiple of 9?") shows the modulo example, not its source task's if/else one. Variants of derived templates (one per bank task) use their `source` task's example, which has the same unit, type and skills. Running the tool again changes nothing.
- **Effect on the level:** using it means the task can't be a strong pass, so it can't count towards moving up. It does **not** count towards the 3-hints move down, it doesn't move the student up or down, and it doesn't change the pass or fail streaks.
- **Afterwards** the same task is offered again at the same level: it stays on screen, or, if it had already ended unpassed (a wrong predict choice), a **Try this task again** button sets it again.
- **Logged** in the attempt log as a row with `record_type` = `hint` and `hint_type` = `show-me-how` (see the data dictionary).

## The explainer

Every task in the A-level units has an `explainer`: one short, plain-English sentence that names the idea and says what happened in this task (for example "Each call must pass a smaller number, n - 1, so the calls move towards the base case n == 0 and stop.").

- **When it is shown:** only once the task is passed, or straight after the second wrong check (`EXPLAINER_AFTER_WRONG_CHECKS` and `explainerShown` in `app.js`). It is never shown before that. A predict task in practice ends after one check, so there it appears after a pass; in an assignment (unlimited tries) it can appear after the second wrong choice.
- **Where:** in a box labelled "The idea" above the task's buttons, so it comes before the Skip option. It is hidden and empty until then.
- **Predict tasks:** the explainer never contains the right option's text, so it doesn't give the answer. `tools/unit-tasks.js` (`explainerProblems`) refuses one that does, or one that isn't a single sentence, and `tests/validate.js` checks every task and template variant.
- **Templates:** a derived template inherits the explainer, changed like its description (the same numbers and words), so it fits each variant. The hand-written A-level templates have their own.
- **Teacher view:** the Task browser shows it under the hints.
- **No database change:** it is content in `tasks.json` and `templates.json`. It isn't stored with attempts or exported.

## Never repeating a passed task

- Every task has a **fingerprint**: a bank task's id, or a template variant's template id plus its parameter values.
- The fingerprints of passed tasks are stored per student, per unit (`passedFingerprints`). **A passed fingerprint is never served again** in that unit, in practice or Endless mode. A student who resets their own progress keeps them.
- **Failed tasks may come back.** A failed template variant is remembered (`failedVariants`) so it can be set again.
- **Order within the student's level:** bank tasks not yet passed (never-seen first), then template variants failed before, then new template variants. The same task is never served twice in a row. New variants are drawn until one hasn't been passed (`MAX_NEW_VARIANT_TRIES` draws), so the pool doesn't run out.
- Derived variants need Python to work out their outputs, so the page says "Getting your next task ready…" for a moment while one is made. Bank tasks come first, while Pyodide loads.

## Glowing completion card

When a student passes a level 10 task in a unit, that unit's card on the landing page gets a glowing gold border and "★ Level 10 passed". This is separate from *completing* the unit (2 strong passes at Level 10, which unlocks Endless mode), though completing also turns the glow on.

- CSS only. The colours are the theme tokens `--glow` and `--glow-outer`, set for each of the Light, Dark and High contrast themes.
- The glow pulses gently. With `prefers-reduced-motion: reduce` it's a static glow with no pulsing.

## Progress summary (`progress.html`)

Linked as **My progress** on the landing page. There is one card per unit showing:

- the current level
- the percentage of the unit's practice tasks passed (different bank tasks passed at least once; placement tasks aren't counted)
- how many of the unit's skills are secured

Clicking a card opens a list of that unit's skills, each marked **Secured**, **In progress** or **Not started**.

- **Secured** means the student passed `SECURED_PASSES_IN_A_ROW` (2) tasks in a row that use the skill, with `SECURED_MAX_HINTS` (1) or fewer hints each time. Only tasks with that skill count towards the run. Once secured, a skill stays secured.
- **In progress** means they've tried at least one task with the skill.

Skills come from each task's `skills` field. Progress saved before skills were tracked is rebuilt from the student's history the first time it's loaded.

**What a unit's score means.** The top of the page says: "A unit's score goes down a little each week unless you pass its level 10 challenge with no hints." Each unit card, and the unit's own page, then has one plain sentence from its [secured score](#secured-score) (`secured.js` `studentNote`, so it always matches the score on the unit cards):

- at 100%: "Secured. Keep it at 100% by doing a level 10 pass with no hints before Monday 16 November." The date is the last level 10 pass with no hints plus 7 days, the first day the score would drop (`keepByDate`). Once a unit can no longer drop (after five returns), it says "Secured. It stays at 100% now."
- between 50% and 90%: "Your score is 80%. A level 10 pass with no hints brings it back to 100%."
- not secured yet (including a unit whose quick check isn't done): "Reach level 10 and pass twice with no hints to secure this unit."

## Completing a unit, Endless mode and "Write from scratch"

**Completing a unit.** A unit is completed when the student meets the normal move-up rule at Level 10 (2 strong passes in a row there). They see a message, and the teacher's level log records it. Completing a unit unlocks two things for it:

- **Write from scratch:** in that unit's practice at Level 10, every 3rd task (`SCRATCH_EVERY_N_TASKS`) is a from-scratch challenge. It has a description, a blank editor and tests with random inputs. Each unit's challenges also use skills from the units before it. For example, Selection's use `str()`, `//` and `round()`.
- **Endless mode** (`endless.html`, linked from the landing page):
  - **Choosing units:** there's a checkbox for each unit, showing the student's level in it. Units not yet completed are greyed out with a message saying what's needed.
  - **Which task comes next:** a random ticked unit, at the student's level in that unit, by the same rule as practice (see "Never repeating a passed task").
  - **Combined tasks:** with 2 or more units ticked, there's a 35% chance (`ENDLESS_COMBINED_CHANCE`) that the next task is a combined one, using skills from two units. A combined task can be set when the student's level in each of its units is at least the template's level. The result counts in each of those units.
  - **Levels:** they move up and down by the same adaptive rule as normal practice. The mode never ends.

## Templates (`templates.json`)

A template is a task in the `tasks.json` format with `{{expression}}` placeholders, plus:

| Field | Meaning |
|---|---|
| `units` | `["maths"]`, or two units for a combined task |
| `params` | values drawn once per variant: `{"int": [lo, hi]}`, `{"choice": [...]}` or `{"sample": [[...], k]}` |
| `values` | derived values, as JS expressions, e.g. `"price * qty"` |
| `where` | optional condition; variants where it is false are redrawn |
| `test`, `testParams`, `testValues`, `testWhere`, `testCount`, `testCases` | one test template with its own random inputs, drawn `testCount` times. `testCases` adds fixed cases first, e.g. boundaries such as `{"m": "limit - 1"}`. An input can be `{"list": "expression"}` to give several inputs at once, for loops that read a different number of values in each test, e.g. `{"list": "prices.concat([0])"}` |
| `tests` | or a fixed list of tests |
| `shuffleOptions` | (predict) shuffle the options, so the right answer moves around |
| `source` | the bank task it was made from, or the closest one. Its worked example is used for "Show me how" unless the template has its own `worked_example` (every non-derived template does) |

- **Expected outputs** of these hand-written templates are worked out from the drawn values, not by running the solution. Helpers `pyround` (Python's `round`), `fl` (how Python prints a float), `idiv`, `mod` and `pylist` (how Python prints a list) keep them matching what Python prints. `pyRandom(inputs)` gives the same `randint()` and `choice()` results that a program gets when it is checked with those inputs (see [Random numbers when code is checked](#random-numbers-when-code-is-checked)).
- **Same seed, same variant.** The same template and seed always give the same task.
- **Every variant has a fingerprint:** its template id plus the values drawn for it (including the values drawn for its tests). A passed fingerprint is never served to that student again in that unit.
- **What's in the file:**
  - 677 derived templates, one made from each practice task (see below)
  - 60 single-unit templates, one per unit per level for the six units that came first (the later units rely on their derived templates)
  - 55 combined templates. Every pair of units taught one after the other has at least 3: Output + Variables, Variables + Data types, Data types + Maths, Maths + Selection, Selection + Condition-controlled loops, both loops units together, Count-controlled loops + Strings, Strings + Random, Random + Lists, Lists + Functions (no return value), the two functions units, Functions (return values) + File handling, and File handling + 2D arrays. Data types also has 3 with Count-controlled loops (from when it came after them), 3 with Strings, and Variables + Maths keeps its 3. Combined templates with File handling are fill-in and Parsons puzzles, like the unit.
  - 39 from-scratch templates, three per unit except File handling, which has none

Templates are expanded by `templates.js`, which both the browser and the test script use.

### Templates made from the task bank (`"derived": true`)

`node tools/derive-templates.js` makes one template from every practice task (placement tasks stay a fixed bank with none). The template keeps the task's unit, level, type, skills, misconception tags and buggy variants. It changes the values and the context, so it tests the same idea with different numbers:

- **Numbers.** Every number in the code and in the tests becomes a parameter. They are all scaled by the same random factor and nudged a little, so they keep their order, sign and size: boundaries and branches mean the same thing. A boundary test (49, 50, 51 around a pass mark of 50) and a mistake's "one more" (`range(1, 4)` for `range(3)`) move with their number. `where` conditions throw away odd values: a 0 or 1 where there wasn't one, a negative age, values out of order.
- **Numbers that must not change** stay fixed: 0, 1, 2, 60, 24, 100, 365 and so on, facts of the topic (days in a week, the leap-year rule, π, the Fahrenheit formula), menu choices, and any number that breaks the solution when it changes on its own (for example how many values a loop reads). That last group is found by running the solution with each number changed.
- **Context.** First names, days, school subjects, colours, sports, foods, school places, year groups and form groups such as 7B are swapped for others from the same list.
- **The same change everywhere:** description, starter, solution, fill-in answers, Parsons distractors, hints and buggy variants. So a fill-in task keeps the same number and position of blanks, with the answers worked out from the new values. A Parsons task gets its distractors made again, so they still show the same misconception. A write task keeps its starter style and hints.
- **Expected outputs come from running the solution** (in Pyodide in the browser, with local Python in the tests). A "for example" output in the description is filled in from the variant's own output.
- **Predict tasks** get their wrong options from realistic mistakes: the task's buggy variants, and common-mistake changes to the program (`//` read as `/`, `>=` as `>`, `elif` as `if`, `range` including its stop, `int()` forgotten, both branches running, a print thought to be inside the `if`, and so on). The options are shuffled, and there is always exactly one correct option, as many options as the bank task had (at least 3).
  - Strings and Lists templates also get index and slice mistakes (counting from 1, a slice including its end), `upper()`/`lower()` swapped, a string method thought to change the string, `len()` one out or ignoring spaces, `find()` one out, and `in` read as `not in`.
  - Random templates also get `choice()` thought to give the whole list or string, and `randint()` thought to leave out its top number.
  - Functions templates get a call left out, printed as text, or run twice; `def` thought to run the function straight away; a variable passed in quotes; `print()` instead of `return`; `return` left out; and a result not stored.
  - File handling templates get modes `"w"` and `"a"` swapped, `strip()` left out, `"\n"` left out or thought to be added by `write()`, and `readline()` read as `read()`.
  - 2D arrays templates get the index mistakes above, the row and column swapped, and `len(grid)` and `len(grid[0])` mixed up.
  - These rules apply only to templates of those units, so no other task's options change.
- **Checked when made:** a variant is thrown away, and the next draw tried, if the solution fails or doesn't use all its inputs, a buggy variant passes every test, a distractor equals a solution line, or a predict task can't get enough different wrong options.
- **Hand-written changes** (`OVERRIDES` in the tool) cover tasks the rules can't vary well: tasks about text with no numbers (linked lists of strings that change together, such as a country and its capital), hints that work through a sum (rewritten to use the variant's own values), and numbers that are facts.
- **Program runs are limited by lines, not time** (`MAX_LINES` in `templates.js`, using `harness.run_code_limited`), so a buggy variant that loops for ever stops quickly and in the same way in the browser and in the tests.

The tool reports any template that can't make 5 different variants, and lists numbers in a variant's text that its code, tests and outputs don't use, for a person to check. Run it again after changing a practice task.

## How difficulty works

### Levels: the same ladder in every unit

| Level | Task type | What the student does |
|---|---|---|
| 1 | Predict | Read a short program and pick its output |
| 2 | Predict | Wrong answers are built from common mistakes |
| 3 | Fill in the blanks | One blank (an operator, keyword or value) |
| 4 | Fill in the blanks | Two blanks |
| 5 | Parsons | Short puzzle, one distractor line |
| 6 | Parsons | Longer, two distractors based on common mistakes |
| 7 | Fill in the blanks | A whole line is blank |
| 8 | Write | Part of the program is given; write the rest |
| 9 | Write | Whole program from a description |
| 10 | Write | Extended program |

Some units change a few levels (`levelTypes` and `levelNames` in `curriculum.js`): File handling, Validation and Authentication (see below), Trace tables (a trace table at every level), and the five searching and sorting units, whose ladder is:

| Level | Task types | Tasks in each unit |
|---|---|---|
| 1–2 | Predict | 5 per level |
| 3–4 | Pick the missing line (`partial-parsons`) and predict | 4 and 2 per level |
| 5–6 | Fill in the blanks and trace table | 3 and 2 per level |
| 7–8 | Trace table and Parsons | 2 and 1 per level |
| 9 | Trace table and a short write | 1 and 1 (Merge sort: 2 trace tables) |
| 10 | Write the whole algorithm | 1 (Merge sort: a full trace of a longer list) |

A level can have two task types: `levelTypes` then gives a list, whose first type is the level's main one (`Curriculum.levelTypes()` gives the list, `levelType()` the main type). These units have fewer bank tasks at the top levels, so after the bank tasks are passed the student gets variants made from the templates.

The twelve A-level units share another ladder (`A_LEVEL_TYPES` in `curriculum.js`):

| Level | Task types |
|---|---|
| 1–2 | Predict |
| 3–4 | Fill in one blank, then two |
| 5–6 | Parsons (one distractor, then two), or pick the missing line |
| 7–8 | Trace table, or a short write |
| 9–10 | Write a full program, or a longer trace table |

Their number of tasks at each level follows from their coverage maps, so it differs from level to level (at least 2 practice tasks at every level).

### Skills

Every task has 1–3 **skills** (the `skills` field), chosen from a fixed list for its unit in `curriculum.js`. The fast move up counts them, and the next task is chosen to have a different skill from the last one where possible.

| Unit | Skills |
|---|---|
| Output and sequence | print, strings, comments, sequence, sep/end |
| Variables and input | assignment, reassignment, input, int(), str(), concatenation |
| Data types and casting | integer, real, boolean, string, casting, type-choice |
| Maths in Python | arithmetic, division, integer-division, modulo, power, precedence, rounding |
| Selection | if, if/else, elif, comparison, boundary, and/or, not, input-conversion, modulo-conditions, input-validation |
| Condition-controlled loops | while, counter, accumulator, sentinel, input-validation, menu, and/or, infinite-loop |
| Count-controlled loops | for, range, loop-variable, step, nested-loop, counting, accumulator |
| Strings | length, indexing, slicing, upper/lower, find, replace, in |
| Random | import, randint, choice, simulation |
| Lists | list, indexing, append, length, list-loop |
| Functions, no return value | def, call, parameter, argument, print-in-function |
| Functions, return values | return, call, parameter, store-result |
| File handling | with-open, mode, write, read, lines, close |
| 2D arrays | list-of-lists, indexing, nested-loop, length |
| Validation | presence, length, range, format, type-check, re-ask, validation-function |
| Authentication | match, known-users, both-match, which-wrong, attempts, login-loop, presence, validation-function |
| Trace tables | trace-assignment, trace-output, trace-input, trace-selection, trace-loop, trace-list |
| Linear search | linear-search, found-flag, not-found, position, count-matches |
| Binary search | sorted-list, midpoint, halving, bounds, binary-search |
| Bubble sort | compare-pair, swap, pass, bubble-sort, early-stop |
| Insertion sort | key, shift, insert, insertion-sort, sorted-part |
| Merge sort | split, merge, compare-fronts, leftovers, merge-sort |
| Recursion | self-call, base-case, recursive-number, recursive-list, return-through, call-trace, loop-vs-recursion |
| Scope and parameters | local, global, pass-value, pass-list, mutable, param-or-global, scope-trace |
| OOP: classes and objects | class, object, init, self, attribute, object-list, class-vs-object |
| OOP: methods | method, change-attribute, return-method, method-call, method-brackets, method-trace |
| OOP: encapsulation | private, getter, setter, setter-check, direct-change |
| OOP: inheritance and polymorphism | subclass, inherit, super, override, polymorphism |
| Debugging | error-message, error-line, first-wrong-value, fix-bug, several-bugs, choose-line |
| Records and tuples | tuple, field-index, unpack, immutable, record-list |
| Stacks and queues | stack, queue, empty-check, stack-queue-class, pointers, stack-use |
| Linked lists | node, traverse, insert-front, insert-after, delete-node, search-list |
| Hash tables | hash-function, store-key, collision, linear-probe, hash-search, string-hash |
| 3D arrays | index-3d, len-3d, loop-3d, build-3d, total-3d |

A unit can keep a skill's tasks out of its lower levels with `skillMinLevel` in `curriculum.js`; no unit uses it at the moment (Selection's `selection-in-functions` tasks, the only ones that did, were removed).

Each skill has one name everywhere. `indexing` and `length` are in both the Strings and the Lists lists, `accumulator` is in both loops units' lists, and `and/or` and `input-validation` are in both Selection's and Condition-controlled loops' lists. A skill that is in more than one list counts for the task's own unit, so a running total in a `while` task counts in Condition-controlled loops and one in a `for` task counts in Count-controlled loops. (Condition-controlled loops used to call these two skills `and-or` and `validation`; saved progress under the old names is moved to the new ones when it loads.)

**The loops units build on Selection.** Students already know `if`, `elif`, comparisons and `and`/`or`, so in each loops task the only new idea is the loop.

- **Condition-controlled loops** covers counting up and down, running totals, sentinel values ("keep asking until stop or 0"), input validation, `and`/`or` in the condition, repeating menus, selection inside a loop, and finding and fixing a loop that never ends. At level 10 it combines validation, a running total and a sentinel.
- **Count-controlled loops** covers `range(n)`, `range(start, stop)` (the stop isn't included), steps including negative ones, using the loop variable in a calculation, counting with an `if` inside the loop, nested loops, looping over the letters of a string, and asking how many times to repeat. It also includes tasks on choosing between `while` and `for`.
- **Contexts** are UK school ones: bus fares, library fines, game lives, shop totals, password attempts, quiz scores and register counts.

**Moved from Selection.** The 20 Selection tasks whose main idea was a `while` loop (`loops-L1a` … `loops-L10b`) and the placement task `sel-P9b` are now in Condition-controlled loops, renamed `while-L1a` … `while-L10b` and `while-P9a`. Each one keeps its old id in a `former_ids` field. A new Selection placement task, `sel-P9c`, replaces `sel-P9b`.

**Selection trimmed.** Selection keeps 74 practice tasks (7 or 8 at each level, none using a function) and its 8 placement tasks. The other 115 practice tasks were removed, including all 20 `functions-L1a` … `functions-L10b` (so the `selection-in-functions` skill is gone too), with the 115 templates derived from them. Each removed id is in `former_ids` on a kept task (the same family and level where there is one, otherwise the nearest), marked `former_ids_are_replacements` because each was a different task: old assignment links, Task browser searches and old attempts in the teacher view still find a task, but a student's saved progress on a removed task isn't moved onto it. `ifelse-L10a` gained a `MISSING_ELSE` buggy variant, so that misconception still has three bank tasks.

**Data types and casting** (unit id `data-types`, task ids `types-L…`, placement `types-P…`) comes between Variables and input and Maths in Python, so it uses only casting, types, `+ - * /` and comparisons that give True or False: no `round()`, `if`/`else` or loops.

- **Replaced when it moved:** it was written to come after the loops units, so 11 tasks used `round()` (Maths) or `if`/`else` (Selection). `tools/archive/replace-types-round-if.js` replaced them with tasks of the same level, type and skills: `types-L5c`, `L8a`, `L8b`, `L9a`, `L9b`, `L9c`, `L10a`, `L10b`, `L10c`, `P7a` and `P9b` became `types-L5d`, `L8d`, `L8e`, `L9d`, `L9e`, `L9f`, `L10d`, `L10e`, `L10f`, `P7c` and `P9c`. Each lists the old id in `former_ids` with `former_ids_are_replacements`, so older attempts still find it but its saved progress isn't moved across. The three from-scratch templates that used `round()` were replaced too (`scratch-types-trip-cost`, `scratch-types-height-check`, `scratch-types-receipt-type`). The combined templates with Maths and the loops units still use those units' ideas, because they're only set to students who have both units.
- **Exact real numbers:** where a task adds or multiplies real numbers, its tests use halves and quarters, which Python adds exactly, so no output looks like `0.30000000000000004`. Its derived template uses fixed sets of such values (`testSets` in `tools/derive-templates.js`) instead of scaling them.

- **What it teaches:** the four types in the spec: integer (`int`), real (Python's `float`), Boolean (`bool`) and string (`str`); choosing the right type for a value (a shoe size, a weight, a yes/no flag); and casting with `int()`, `float()`, `str()` and `bool()`.
- **The usual rules apply:** every task that reads a number casts it and says so; printing uses commas; the word *casting* appears in every task that converts a value.
- **Its levels follow the same ladder:**
  - Levels 1 and 2 predict `type()` and `7` vs `7.0`, the float a `/` gives, the comma's space, `int(input())`, and `bool("False")`.
  - Levels 3, 4 and 7 fill in a casting function or a whole casting line.
  - Levels 5 and 6 are Parsons puzzles where the distractors cast to the wrong type.
  - Levels 8 to 10 read values and cast each to a suitable type. Level 9 asks for a comment saying why a type was chosen, which the checker can't test.
- **Misconceptions:** two new ids, `INT_OF_DECIMAL_STRING` and `BOOL_CAST_TRAP`, alongside `INPUT_NOT_INT` and `STRING_PLUS_INT`.
- **Templates:** derived templates for predict tasks about `type()` get wrong options from four type mistakes, which apply only to programs that call `type()`:
  - a whole number read as a real number
  - a real number read as a whole number
  - quotes ignored
  - `type()` thought to show the value
- The tools that made the unit are `tools/add-data-types-unit.js` and `tools/add-data-types-templates.js`.

**Strings, Random and Lists** come after the loops units, in that order. Each has 32 practice tasks (4 at levels 1 and 2, 3 at every other level) and 8 placement tasks (2 at each of levels 2, 5, 7 and 9), on the same ladder as every unit. The Python stays within KS3 and J277, and none of them uses file handling, SQL, functions or recursion. Validation and authentication are not in these units.

- **Strings** (`strings`, task ids `str-L…`/`str-P…`): `len()`, indexing from 0, slicing (`[a:b]` stops before `b`), `upper()` and `lower()`, `find()` (and its `-1`), `replace()` and `in`. No `split()`, `join()`, `strip()` or other methods.
- **Random** (`random`, `rand-L…`/`rand-P…`): `import random`, `random.randint()` (both ends included) and `random.choice()` on a list or a string, used for dice, coins, picking teams and guessing games. No `random.seed()`, and no other functions. Predict tasks print the same thing whatever number comes up (for example "is the roll from 1 to 6?"), so the answer can be worked out.
- **Lists** (`lists`, `list-L…`/`list-P…`): making a list, indexing (and changing an item by index), `append()`, `len()`, and `for` loops over a list or its indexes. No list comprehensions, list slicing, `sort()`, `sum()`, `max()` or `min()`: totals and largest values are found with a loop, as in the GCSE.
- **Hints use the skill list's words:** a hint that names a skill says `len()`/length, indexing, slicing, `upper()`/`lower()`, `find()`, `replace()`, `import`, `randint()`, `choice()`, `append()` or loop, never another word for it (such as substring or array). The feature tests check this.
- **Every hint and rule from the other units applies:** casting is named wherever input is converted, printing uses commas, and text built with `+` and stored has a hint saying why.
- **Misconceptions:** six new ids (see [Misconceptions](#misconceptions)), alongside `INPUT_NOT_INT` and `STRING_PLUS_INT`. Their placement tasks have no buggy variants, by rule (as in every unit from here on).
- **Templates:** every practice task has a derived template, with hand-written swaps in `tools/derive-templates.js` for the text-only tasks. Each unit has 3 from-scratch templates and 3 combined with the unit before it.
- **Tools:** `tools/add-strings-unit.js`, `tools/add-random-unit.js` and `tools/add-lists-unit.js` (using `tools/unit-tasks.js`), and `tools/add-strings-templates.js`, `tools/add-random-templates.js` and `tools/add-lists-templates.js` (using `tools/hand-templates.js`). Data types' templates with Strings are in `tools/add-data-types-templates.js`.

**Functions (two units), File handling and 2D arrays** come after Lists, in that order, with the same 32 practice tasks (4 at levels 1 and 2, 3 at every other level) and 8 placement tasks each. None of them uses SQL, recursion, classes, list comprehensions or `import`.

- **Functions, no return value** (`functions-basic`, task ids `fb-L…`/`fb-P…`): level 1 starts gently (a function that prints, calling it twice, a function that is never called, one parameter). Then calls in loops, two parameters, an argument in quotes, and functions that call each other. No task uses `return`.
- **Functions, return values** (`functions-return`, `fr-L…`/`fr-P…`): `return`, using the result of a call (in a sum, a comparison, a print), and storing it in a variable. The traps include a function that forgets `return`, so printing its result shows `None` (`fr-L2a`), printing instead of returning, code after `return`, and a result that is never stored.
- **File handling** (`file-handling`, `file-L…`/`file-P…`): predict, fill-in and Parsons tasks only, with no write or from-scratch tasks. Pyodide has no real files, so every program makes its own file (opens it with `"w"`, writes, closes it, then opens it with `"r"` and reads it), and no task reads a file the student would have to supply. `with open(...) as file:` is the main pattern; a few tasks write `open()` and `close()` out. It covers modes `"w"`, `"a"` and `"r"`, `write()` (and that it adds no new line), `read()`, `readline()`, `for line in file:` and `strip()`.
  - **Its own levels 8 to 10.** Every other unit's levels 8 to 10 are write tasks, so this unit has `levelTypes` and `levelNames` in `curriculum.js`: level 8 is "Fill in two whole lines", and levels 9 and 10 are longer Parsons puzzles. `noScratch` means it never sets write-from-scratch tasks. `tests/validate.js` uses these instead of the usual ladder.
  - **Each program runs in its own empty folder** (`harness.py`), which is deleted afterwards, in the browser and in the tests. So a file can't last from one run, or one test, to the next, and nothing is written into the project folder.
- **2D arrays** (`arrays-2d`, `grid-L…`/`grid-P…`): a list of lists, `grid[row][col]` (reading and changing an item), `len(grid)` for rows and `len(grid[0])` for columns, and nested loops to read, total, search and print a grid. No `numpy` or other import.
- **Hints use the skill list's words** (`def`, call, parameter, argument, `return`, store, `with open`, mode, `write()`, `read()`, line, `close()`, list of lists, indexing, nested loop, `len()`), and the feature tests check every task.
- **Misconceptions:** ten new ids (see [Misconceptions](#misconceptions)), with `INDEX_FROM_ONE` and `INPUT_NOT_INT` used again. Their placement tasks have no buggy variants, by rule.
- **Error messages:** new advice for a missing file, reading a file opened to write (or the other way round), using a closed file, `write()` given a number, and a `None` from a missing `return`.
- **Tools:** `tools/add-functions-basic-unit.js`, `tools/add-functions-return-unit.js`, `tools/add-file-handling-unit.js` and `tools/add-arrays-2d-unit.js`; templates in `tools/add-functions-templates.js`, `tools/add-file-handling-templates.js` and `tools/add-arrays-2d-templates.js`.

**Validation and Authentication** come after 2D arrays, in the Validation group, in that order. Both use their own ladder (`levelTypes` and `levelNames` in `curriculum.js`): levels 1–2 predict, 3–4 fill in the blanks, 5–6 Parsons, 7–8 write a short check ("Write a short check", "Write a longer check"), and 9–10 write a full program. Each has 8 placement tasks (2 at each of levels 2, 5, 7 and 9, as in every unit), with no buggy variants.

- **Validation** (`validation`, task ids `val-L…`/`val-P…`): 50 practice tasks, 5 at each level, one for each kind of check. The id's last letter says which: `i` presence, `l` length, `r` range, `f` format, `t` type (skills `presence`, `length`, `range`, `format`, `type-check`, each task's first skill). Each task has one or two tests: where there are two, one answer passes the check and one fails it. It uses `input()`, `.strip()`, `len()`, comparisons, `and`/`or`/`not`, `in`, `.isdigit()`, `int()` after the check, `while` to ask again, and at level 10 a function that returns `True` or `False`. Format checks also use indexing and slicing from Strings (`phone[0] == "0"`, `text[:2].isdigit()`).
- **Authentication** (`authentication`, `auth-L…`/`auth-P…`): 30 practice tasks, 3 at each level, each the same step with different stored details and inputs: a username match with `==`, a password match, `in` a list of known usernames, both with `and`, a login message (Parsons), a counter of failed attempts (Parsons), which part was wrong, three attempts with `while`, a presence check before the login, and a login system with `check_login()` returning `True` or `False`. Everything is simulated: the stored usernames and passwords are variables or plain lists in the program.
- **Out of scope in both:** `try`/`except`, password hashing, `.isalpha()`, `.startswith()`, regular expressions, dictionaries, files and databases. The feature tests check this.
- **Misconceptions:** seven new ids (see [Misconceptions](#misconceptions)): `AND_OR_CONFUSED`, `REASK_CONDITION_UNCHANGED`, `ISDIGIT_NEGATIVE`, `IN_NOT_EQUALS`, `EMPTY_AFTER_CAST`, `USERNAME_CASE_MISMATCH` and `ATTEMPTS_NOT_COUNTED`, each on 3 or more tasks. Existing ids are used again where they fit: `EQUALS_VS_DOUBLE_EQUALS` (`=` in a login check), `BOUNDARY_LT_VS_LTE` and `GT_VS_GTE` (an end value of a range), and `INPUT_NOT_INT`. The `=` variants are matched by their own error (`SyntaxError:assign-in-condition`), so `tools/unit-tasks.js` accepts that one syntax error in a buggy variant and still refuses any other.
- **"Show me how":** a worked example for every skill, in `tools/worked-examples.js`: each kind of check, each Authentication step, the re-ask loop (Validation level 8 tasks that ask again have `re-ask` as their first skill) and the validation function (Validation level 10 tasks have `validation-function` first).

**The five Validation units** (2026-11) come after Validation, in the Validation group, one for each kind of check. The old Validation unit is kept as it is.

| Unit | Task ids | Skills |
|---|---|---|
| **Presence checks** (`validation-presence`): refuse a blank answer, including one that is only spaces | `pres-L…`/`pres-P…` | `presence`, `strip-spaces` |
| **Type checks** (`validation-type`): check that text is a whole number before `int()` | `typ-…` | `type-check`, `negative-numbers` |
| **Range checks** (`validation-range`): a number between limits, with the right ends included | `rng-…` | `range`, `boundaries` (and `type-check`, used at level 10) |
| **Format checks** (`validation-format`): allowed words, characters at positions, digits in slices | `fmt-…` | `format`, `positions` |
| **Length checks** (`validation-length`): an exact length, a most, a least, or between two limits | `len-…` | `length`, `least-and-most` |

- **Tasks:** each unit has 30 practice tasks (3 at each level) and 8 placement tasks (2 at each of levels 2, 5, 7 and 9, with no buggy variants or templates), and lists `re-ask` and `validation-function` too. Its smaller skill gives students a fast move up. The ladder is the old unit's: 1–2 predict, 3–4 fill in the blanks, 5–6 Parsons, 7 "Write a short check", 8 "Write a longer check", 9 a full program, 10 "Write a validation function". Whole numbers only, and format checks are case-sensitive (no `.upper()` or `.lower()`).
- **Every variant draws its input from both sides of the check.** A non-predict task has two tests, one answer that passes and one that fails (or fails and then passes). A predict task names the typed input in its description, and its derived template changes that input (the `says` override in `tools/derive-templates.js`), so the right answer changes too. The three predict tasks at each predict level have different right answers. The tasks and these overrides are in `tools/validation-units-tasks.js`, added by `tools/add-validation-units.js` (`--check` checks them first).
- **Templates:** 150 derived (one per practice task), 18 combined (3 for each pair of neighbouring units: Validation and Presence, Presence and Type, Type and Range, Range and Format, Format and Length, Length and Authentication) and one write-from-scratch template per unit, in `tools/add-validation-units-templates.js`.
- **Server:** migration `0015_validation_units.sql` adds the five ids to the four unit checks (keeping `validation`), and `_shared/rows.ts` lists them. Deploy both before publishing the website.
- **Variety:** every level of each unit offers at least 90 different template variants (93 for most levels). A template that varies text (most Presence, Format and Length ones) has 8 test sets and 4 contexts: linked words changed together everywhere (`CONTEXTS` in `tools/validation-units-tasks.js`), with the same check and the same right-answer logic. A Type check predict template also offers the typed answer itself as a wrong option (`wrongOutputs`, used by `templates.js`), because its program's common mistakes mostly stop at `int()`, so answers on either side of the check make variants.
- **Checks:** `tests/validation-units-check.js` (run by the feature tests) makes every variant of each template with up to 150 (over 5,000 in all) and checks each one. It also simulates a climb in every unit: a student who passes everything reaches level 10, and one placed at level 7 who fails every level 7 task never runs out of tasks, with no two tasks in a row sharing an id or a right answer.
- **The old Validation unit** is only shown to a student who has started it: any saved state in it (a level, placement, passed task or log) or any attempt. It is then called "Validation (old version)". The rule is `Curriculum.studentSeesUnit` and `studentUnitTitle`, used by the home page, My progress, endless mode and the practice page's title. Teachers see every unit as before.
- **Templates:** every practice task has a derived template (the text-only ones with hand-written swaps or test sets in `tools/derive-templates.js`). Each unit has 3 write-from-scratch templates and 3 combined with the unit before it (2D arrays + Validation, Validation + Authentication).
- **Worked examples use their own context** (a swimming club, a bowling alley, a games console, a safe), so no prompt or message is the same as a task's: `tests/validate.js` checks this for every task.
- **Tools:** `tools/add-validation-unit.js` and `tools/add-authentication-unit.js` (using `tools/unit-tasks.js`); templates in `tools/add-validation-templates.js` and `tools/add-authentication-templates.js`.

**Debugging (GCSE)** (`debugging-gcse`, task ids `bug-L…`/`bug-P…`) comes after Authentication, in the Validation group. It is a different unit from the A-level **Debugging** (`debugging`, ids `dbg-…`, in A-level: Programming techniques). It teaches students to find and fix errors. Every task has two parts:

1. **What kind of error is it?** The error question (the `error_kind` part of a task, `Checker.errorKindQuestion`):
   - Levels 1–7: two answers, "Syntax error" or "Logic error". The program has one error.
   - Level 8: the two answers are the definitions, shown as the options before the student answers, without the words "syntax" or "logic": "It breaks the rules of the programming language, so the program will not run." and "It does not stop the program running, but the program gives the wrong result." After the task, the full definitions are shown: "A syntax error breaks the rules of the programming language, so the program will not run." and "A logic error does not stop the program running, but the program gives the wrong result."
   - Levels 9–10: the program has one syntax error and one logic error. Both lines are shown, and the student says which is which.
2. **Fix it**, with the level's usual task type: 1–2 predict what the *fixed* program prints, 3–4 fill in the blanks of the fixed program, 5–6 Parsons (the line with the error is a line not needed; level 6 has a second one), 7–10 write (the editor starts with the program with the error(s) in it; level 7 "Fix a short program", 8 "Fix it, then match the definition", 9 "Fix two errors", 10 "Fix two errors in a longer program").

- **Checking:** part 1 must be answered first, and both parts must be right to pass. A wrong part 1 is a failed check (category `WRONG_ERROR_KIND`); the program isn't run. On a predict task, one check finishes the task, as a wrong prediction does. Once the task is finished, the right answers are shown with each definition.
- **Errors are real:** a syntax error is one Python refuses to run (a missing colon, bracket or quote mark, `=` for `==`, a misspelt key word, a missing comma). A logic error runs but prints something wrong on at least one test. `Checker.errorKindRunProblems` checks this by running the program with the errors (and each error on its own, at levels 9–10) for every bank task (`tools/unit-tasks.js`), every template variant (`templates.js` throws away a variant whose errors no longer behave) and every combined template (`tools/add-debugging-gcse-templates.js`), and `tests/validate.js` checks every task and variant again.
- **Tasks:** 40 practice tasks (4 at each level; levels 1–8 have 2 syntax-error and 2 logic-error tasks) and 8 placement tasks (2 at each of levels 2, 5, 7 and 9), as the other GCSE units have. Skills: `syntax-error`, `logic-error`, `error-definitions` (level 8), `two-errors` (levels 9–10). No write-from-scratch tasks (`noScratch`): the write tasks start from a program with errors. In `tools/debugging-gcse-tasks.js`, added by `tools/add-debugging-gcse-unit.js` (`--check` checks them first).
- **Variety:** each practice task has 8 test sets (or 8 typed answers for predict) and 4 contexts (`OVERRIDES` in `tools/debugging-gcse-tasks.js`, read by `tools/derive-templates.js`). Numbers never change, so the errors stay where they are. Each derived template makes 31 different variants: 124 at every level.
- **Templates:** 40 derived and 6 combined (3 with Authentication, 3 with Trace tables, each with its own error question), in `tools/add-debugging-gcse-templates.js` (`--check` runs every variant's error question first).
- **"Show me how":** one worked example for each task type (`debugging-gcse:predict`, `:fill`, `:parsons`, `:write` in `tools/worked-examples.js`: a zoo, a bakery, a garden centre and a library). Each shows the fixed program, says what the error was and which kind, and how it was fixed.
- **Checks:** `tests/validation-units-check.js --units debugging-gcse` (run by the feature tests) makes every variant and simulates a climb, as for the Validation units.
- **Server:** migration `0020_debugging_gcse_unit.sql` adds `debugging-gcse` to the four unit checks, and `_shared/rows.ts` lists it. Deploy both before publishing the website.

**Trace tables** (`trace-tables`, task ids `trace-L…`/`trace-P…`) comes after Debugging (GCSE), in the Validation group. Every task is a trace table (see [Trace tables and pick the missing line](#trace-tables-and-pick-the-missing-line)), 3 at each level, with 2 placement tasks at each of levels 2, 5, 7 and 9:

- Levels 1–2: a program of 1–3 lines, the whole table to fill in (level 2 has traps: a copy that doesn't follow, `//`, text that looks like a number).
- Levels 3–4: a longer program with most of the table given: fill in the blanks (`blanks` in the task's trace spec).
- Levels 5–6: programs with input.
- Levels 7–8: selection. The Line column is asked too, so the student works out which lines run.
- Level 9: a loop. Level 10: a full table of about 15 rows.
- It has no write tasks, so `noScratch`. Existing misconceptions are used where they fit (`INT_DIV_VS_DIV`, `GT_VS_GTE`, `SEPARATE_IF_VS_ELIF`, `AND_OR_CONFUSED`, `RANGE_STOP_EXCLUSIVE`).

**Searching and sorting** is the last group: Linear search (`lin-L…`), Binary search (`bin-L…`), Bubble sort (`bub-L…`), Insertion sort (`ins-L…`) and Merge sort (`mer-L…`), 41 tasks each on the ladder above. They have `noPlacement` in `curriculum.js`, so a student starts each at level 1 (the unit's placement is stored as `null`, as for a unit started before placement existed).

- **The same names in every task:** `found`, `pos` and `-1` for not found; `low`, `high` and `mid = (low + high) // 2`; `swapped` and `temp`; `key`, `i` and `j`; `left`, `right` and `merged`. From level 7 up, every list has at least 5 items (a merge's two lists together).
- **No recursion in these tasks.** Merge sort has one short note (`note` in `curriculum.js`, shown on its card): "Merge sort uses recursion, which is an A-level topic. You can learn more about it in the Recursion unit." The tasks themselves practise splitting, merging two sorted lists, and a "bottom-up" merge sort that merges runs of 1, then 2, then 4. Merge sort has no write tasks (`noScratch`): level 9 is two trace tables and level 10 a full trace of eight items.
- **Misconceptions:** eleven new ids, each with buggy variants on 3 or more tasks in its unit: `LINEAR_NOT_FOUND_MISSING`, `LINEAR_STOPS_EARLY`, `BINARY_UNSORTED`, `BINARY_BOUNDS_NOT_UPDATED`, `BINARY_MID_FLOAT`, `BUBBLE_RANGE_OFF_BY_ONE`, `BUBBLE_SWAP_NO_TEMP`, `INSERTION_OVERWRITES`, `INSERTION_KEY_NOT_KEPT`, `MERGE_ITEMS_LOST` and `MERGE_NO_COMPARE`. `INDEX_FROM_ONE`, `GT_VS_GTE`, `INT_DIV_VS_DIV` and `RANGE_STOP_EXCLUSIVE` are used again where they fit. `BINARY_BOUNDS_NOT_UPDATED` variants may run for ever (as `LOOP_NO_UPDATE` ones may): that is how the mistake shows.
- **"Show me how":** each unit has one worked example for each task type it uses (`unit:type` keys in `tools/worked-examples.js`, found before the skill keys), and a trace table example shows its whole table. Trace tables has one for each skill.
- **Templates:** every practice task has a derived template. Their text keeps its line, row and index references ("Line 4", "items[3]", "index 2") as they are, since scaling the numbers in order doesn't move any position, and the list mistakes (an index one out, a slice end) give predict tasks their wrong options. Linear search, Binary search, Bubble sort and Insertion sort have 3 write-from-scratch templates each, and each new pair of units taught one after the other has 3 combined templates (`tools/add-searching-sorting-templates.js`).
- **Tools:** `tools/add-trace-tables-unit.js`, `tools/add-linear-search-unit.js`, `tools/add-binary-search-unit.js`, `tools/add-bubble-sort-unit.js`, `tools/add-insertion-sort-unit.js` and `tools/add-merge-sort-unit.js` (using `tools/unit-tasks.js`). The casting sentences in their input tasks are in those scripts, so building them again gives the same `tasks.json`.

**A-level: Programming techniques** is the first subsection of the last group (`a-level`, subsection `programming-techniques`): Recursion (`rec-L…`/`rec-P…`), Scope and parameters (`scope-…`), Object-oriented programming: classes and objects (`cls-…`), methods (`meth-…`), encapsulation (`enc-…`), inheritance and polymorphism (`inh-…`), then Debugging (`dbg-…`). Each has 26 or 27 practice tasks on the A-level ladder above, and 8 placement tasks (2 at each of levels 2, 5, 7 and 9) with no buggy variants.

- **Coverage maps:** each unit's script (`tools/add-<unit>-unit.js`) has a `COVERAGE` list: each angle of the unit and the tasks that cover it. The feature tests check that every angle has tasks and every task id exists.
- **Taught in lessons, not in the app:** bitwise operations and trees (binary trees included). **Out of scope (in these seven units):** data structures (now in the next subsection), quick sort, Boolean logic, graphs, Big O, computational methods, the programming project, pseudocode, SQL, web technologies and Little Man Computer. No `try`/`except`, dictionaries or libraries beyond the earlier units'.
- **Trace tables with objects:** `harness.trace_code` gives each attribute of an object made from a class in the program its own column (`acc.balance`), so the object-oriented units have trace tasks. A trace table records only the main program's lines, so recursion is traced through what the calls print (the Output column) and the values the main program stores.
- **Debugging:** a predict task's program must run, so levels 1–2 predict what a program with a bug prints and where the mistake first shows. Levels 3–4 show a program that stopped, with its line numbers and error message, in comments, and the student fills in the line and the type of error. Its write tasks start from the program with the bugs in it, so it has no write-from-scratch tasks (`noScratch`).
- **A method named without brackets is never printed** (that shows a memory address, different each run): it is used where its effect is the same every time (it does nothing, counts as True, or gives a TypeError).
- **Misconceptions:** twelve new ids (see [Misconceptions](#misconceptions)), each with buggy variants on 3 or more bank tasks. `RETURN_MISSING_NONE` is reused for a recursive call whose result isn't returned (no `RECURSION_RETURN_MISSING`), and `INDEX_FROM_ONE`, `RESULT_NOT_STORED`, `PRINT_INSTEAD_OF_RETURN`, `GT_VS_GTE`, `BOUNDARY_LT_VS_LTE`, `AND_OR_CONFUSED`, `IN_NOT_EQUALS`, `RANGE_STOP_EXCLUSIVE` and `STRING_PLUS_INT` where they fit.
- **Error messages:** clearer advice for a function that never reaches a base case (`RecursionError`), an object without an attribute (`AttributeError`, mentioning `self.` and `super().__init__`), and a method without `self`.
- **"Show me how":** one worked example for each task type in each unit, in contexts of their own (planets, museums, gardens, ferries).
- **Templates:** every practice task has a derived template (text-only tasks have swaps or test sets in `tools/derive-templates.js`; the line numbers a task names stay fixed). Wrong predict options also come from object mistakes (an attribute's name printed, a change that doesn't happen, a method without brackets). Each new pair of units taught one after the other (Merge sort + Recursion, then each A-level pair) has 3 combined templates, and each unit but Debugging a write-from-scratch template (`tools/add-a-level-templates.js`).
- **Merge sort's note** points students to the Recursion unit (merge sort uses recursion, an A-level topic); the Merge sort tasks themselves don't use it.
- **The recursive function must call itself** in `rec-L8a` (Recursion instead of a loop), `rec-L10a` (Biggest, two ways) and the tasks made from the three templates built on them. Each asks for a recursive function (two of them next to a loop one), and a loop can print the right answer too, so on Check the app also looks at the code (`checker.js` `recursionProblem`). A task is matched by its base id, the part before any `#` (a template's tasks are `d-rec-L8a#123` and so on); the five base ids are `rec-L8a`, `rec-L10a`, `d-rec-L8a`, `d-rec-L10a` and `scratch-rec-power`, and no other task is checked. The function that must recurse is the one that calls itself in that task's own model solution (`power_rec`, `biggest`, `biggest` again, and `power` for the write-from-scratch task). It must be defined, and its body must call it by name; a call only in a comment or a string doesn't count. If not, the attempt fails with "Your function power_rec needs to call itself. Put a call to power_rec inside its own body." (with that task's function name). This applies to every pass, including level 10 passes, endless mode and assignments. The earlier gap, where a loop still passed the template copies, is closed.
- **Tools:** `tools/add-recursion-unit.js`, `tools/add-scope-parameters-unit.js`, `tools/add-oop-classes-unit.js`, `tools/add-oop-methods-unit.js`, `tools/add-oop-encapsulation-unit.js`, `tools/add-oop-inheritance-unit.js` and `tools/add-debugging-unit.js` (using `tools/unit-tasks.js`, whose `nameCasting` adds the casting sentence to every task that casts its input), `tools/add-a-level-misconceptions.js` and `tools/add-a-level-templates.js`.

**A-level: Data structures** is the second subsection of the A-level group (`data-structures`), after Debugging: Records and tuples (`tup-L…`/`tup-P…`), Stacks and queues (`sq-…`), Linked lists (`ll-…`), Hash tables (`hash-…`), then 3D arrays (`a3d-…`). Each has 26 practice tasks on the A-level ladder (3 at levels 1–5 and 7, 2 at levels 6 and 8–10) and 8 placement tasks (2 at each of levels 2, 5, 7 and 9) with no buggy variants, and an explainer on every task, as in Programming techniques.

- **Coverage maps:** `COVERAGE` in each unit's script, as above (5 or 6 angles each).
- **Lists, tuples and classes only:** no dictionaries, `collections`, `deque` or other imports. A stack is a list whose top is its end (`append`, `pop()`, `stack[-1]`); a queue joins with `append` and leaves with `pop(0)`; the array versions use a fixed list with `top`, or `front` and `rear` that wrap round with `% size`. A linked list uses one `Node` class (`data`, and `next`, which starts as `None`). A hash table is a list of `size` slots, hashed with `key % size`, with linear probing `(index + 1) % size`; a word's hash adds its letters' `ord()` codes.
- **Trace tables:** a node's data is a column of its own (`cur.data`), as every object's attributes are (`harness.py`), and each item of a list of numbers or text has its own column (`queue[0]`). A tuple, a `None` next, and a list of lists aren't shown, so records and 3D arrays are traced through the variables they are unpacked or looped into, and the hash table trace tasks mark an empty slot with 0.
- **No buggy variant runs for ever:** a node joined to itself would make a loop that never ends, so the lost-reference variants cut the list short instead (a `next` left as `None`, or `head` walked along the list).
- **Misconceptions:** fifteen new ids, three for each unit, each with buggy variants on 3 or more of that unit's bank tasks (see [Misconceptions](#misconceptions)). Each explanation says what went wrong, why, and what to write instead (short code, never a whole line of a task's solution).
- **"Show me how":** one worked example for each task type in each unit, in contexts of their own (novels, plates, print jobs, lockers, rivers).
- **Templates:** every practice task has a derived template. A hash table's size and the slots its keys hash to belong together, and some hints name a collision ("8 and 13 both hash to 3"), so the Hash tables tasks keep their sizes fixed and change their keys only as whole sets that keep the same collisions, or as the keys typed in (`fixed`, `noNumbers`, `swaps` and `testSets` in `tools/derive-templates.js`). Each new pair of units taught one after the other (Debugging + Records and tuples, then each data structures pair) has 3 combined templates, and each unit a write-from-scratch template (`tools/add-a-level-data-structures-templates.js`). The combined Linked lists + Hash tables templates show chaining (a linked list in each slot).
- **Tools:** `tools/add-records-tuples-unit.js`, `tools/add-stacks-queues-unit.js`, `tools/add-linked-lists-unit.js`, `tools/add-hash-tables-unit.js` and `tools/add-arrays-3d-unit.js` (using `tools/unit-tasks.js`), `tools/add-a-level-data-structures-misconceptions.js` and `tools/add-a-level-data-structures-templates.js`.

### Trace tables and pick the missing line

Two task types were added for these units. Any unit can use them.

- **Trace table** (`trace`). The student reads a program (with line numbers) and fills in a table in the exam layout: a Line column, a column for each variable (a list gets a column for each position, such as `items[0]`), and an Output column. A row is a line that ran and changed a value or printed something.
  - The table is made by running the program with `harness.trace_code`, which records each variable after every line of the main program. `Checker.traceTable` turns the steps into the table, with the task's `trace` spec: `columns` (which variables), `lineColumn` (`given`, `ask` or `none`), `blanks` (only these cells are asked), `givenRows` and `givenColumns`.
  - **Marking:** cell by cell. A value written again where it didn't change counts as empty, so both ways of filling in a table are right. Spaces and one pair of quotes round text are ignored, and `true`/`false` may be any case. `""` is empty text.
  - **Feedback:** wrong cells are marked in the table, except in placement, where only the count is given. A wrong table is `WRONG_OUTPUT`, with its first wrong row as the evidence (`failed_test_number` is that row). A buggy variant's own table rows are stored as `rows` by `tools/build-variants.js`, and the student's first wrong row is compared with the same row, so misconceptions are matched as for other tasks (`recheck.py` too).
  - There is no Run button, and no Expected output box: both would give the answer away.
- **Pick the missing line** (`partial-parsons`). One line of the program is missing (`____` in the starter). The student picks the line from 3 or 4 options, then checks the program against its tests as usual. The options are listed right one first in the unit script, then shuffled the same way each time. Every wrong option must fail a test without a syntax error, and an option can have a misconception (`optionMisconceptions`).
- Both are named in the teacher view, the export (`task_type`) and the Task browser, which shows the whole trace table behind the model solution.

#### Random numbers when code is checked

A program that uses `random` prints different things on different runs, but the checker compares printed output. So when a program runs (Run or Check, in the browser, the tests and `recheck.py`), `harness.py` points the `random` module at a generator seeded from the test's first input:

- **The same test always gets the same numbers.** So Run shows exactly what the example test expects, and a correct program passes every time.
- **Tests with different first inputs get different numbers**, so a hard-coded answer fails the hidden tests.
- **Students never see or write a seed.** `random.seed()` isn't used in any task.
- **The generator is simple:** mulberry32, seeded with the FNV-1a hash of the first input. That's so `templates.js` can give the same numbers (`pyRandom`) and hand-written templates can work out what a program prints. A feature test checks that Python and JavaScript agree.
- **The order of the calls matters**, as it would with real random numbers. A program that asks for its two numbers the other way round, or picks from a list in a different order, gets different values from the expected output. So the Random tasks always say exactly which call to make, and in what order.
- **Programs that don't use `random` are unchanged.**

**Fewer repeated `sep=`/`end=` tasks.** At Output and sequence level 10, four tasks tested the same `sep=` or `end=` idea as a task kept at that level. They were replaced by comma tasks with the same level, type and skills, so the unit still has 14 tasks at level 10:

| Removed | Repeated the idea of | Replaced by |
|---|---|---|
| `out-L10e` (`sep=" \| "`) | `out-L10a` | `out-L10o` Sports day results |
| `out-L10k` (`sep=" - "`) | `out-L10a` | `out-L10p` Bus stop sign |
| `out-L10f` (`end=" \| "`) | `out-L10c` | `out-L10q` Club list |
| `out-L10h` (`end="... "`) | `out-L10c` | `out-L10r` Countdown in one print |

- At levels 1 to 9, each pair of `sep=`/`end=` tasks tests different ideas (one `sep=`, one `end=`), so they were kept. So were all the placement tasks.
- Each new task lists the old id in `former_ids`, with `former_ids_are_replacements: true`. The teacher view then shows an old attempt as "a removed task, replaced by …".
- Because the old task was a different task, its saved progress is **not** moved onto the new one: a student who passed `out-L10e` can still be given `out-L10o`. Imports and `recheck.py` also keep the old id.
- The tool that made this change is `tools/archive/replace-sep-end.js`.

**Removed duplicate.** `sel-L10d` was the same rock, paper, scissors task as `logic-L10b`, so it was removed. `logic-L10b` lists `sel-L10d` in its `former_ids`, so older attempts and exports still find it, and saved progress on `sel-L10d` (including a task in progress) is merged into `logic-L10b` when it loads.

### Adaptive rules

A **strong pass** is a pass that used 1 hint or fewer, and not "Show me how". After each task, the first matching rule applies:

1. **3 or more hints** on one task: down 1 level, even if it was passed.
2. **Recovery drop:** a second fail in a row within 3 tasks of a level increase. The student goes down 1 level, and that level becomes their **ceiling** for the next 5 tasks. This brings back a student who jumped too far, without a bigger penalty.
3. **2 fails in a row:** down 1 level.
4. **Fast move up:** the 5th strong pass in a row, if those 5 tasks cover at least 3 different skills: up 2 levels.
5. **Normal move up:** 2 strong passes in a row: up 1 level.

The level never goes above 10 or below 1, or above the ceiling while one is in force. The two counters work independently: a normal move up resets the 2-pass count but not the 5-pass run. So 5 strong passes in a row over 3+ skills give +1, +1, then +2.

The student sees a short, positive message when their level changes, for example "You've moved up to Level 4!" or "Let's build up a bit more at Level 3."

**Pass and fail:**

- **Pass:** every test passes. A student can try as many times as they like.
- **Fail:** the student skips the task (after confirming), or chooses a wrong answer on a Predict task. Not on a **homework task** (practice or endless, while an open homework covers the task's unit): there a skip keeps the level and the fail streak as they were (see [Homework](#homework)).

Time taken is not used anywhere in the rules.

Separately from the task result, every press of **Check** is recorded as an *attempt* (pass or fail) for the teacher view. A task can have many failed attempts before it is passed; only the task's result counts for the rules above.

### Automatic failure classification

Every failed attempt gets one category, worked out by `Checker.classifyAttempt` in `checker.js`. Students never pick a reason. The categories are checked in this order:

| Category | When | Details recorded |
|---|---|---|
| `SYNTAX` | The code won't compile (syntax or indentation error) | line number |
| `NAME` | A name is used before it is defined | the name, line |
| `TYPE` | An operation on incompatible types, e.g. text + number | the types, line |
| `TIMEOUT` | Stopped after 5 seconds, or printed far too much | – |
| `NO_ANSWER` | Empty editor, no blanks filled, no Parsons lines, or only comments / `pass` | – |
| `ORDER` | Parsons: exactly the right lines, in the wrong order or indentation | – |
| `OTHER_ERROR` | Any other runtime error: `ValueError`, `ZeroDivisionError`, asking for too much input … | error type, line |
| `WRONG_OUTPUT` | Runs, but the output doesn't match | which test, expected, actual |
| `WRONG_CHOICE` | Predict: the chosen option is wrong | chosen and correct options |
| `WRONG_ERROR_KIND` | Debugging (GCSE): the answer to the error question (syntax or logic) is wrong; the program isn't run (checked first) | which part was wrong, and the answers |

- **The student sees a friendly message for each category**, for example "Python couldn't find a name it expected ('scroe') on line 2. Check your spelling, and that you created it before using it." Every category message ends with one **"What to try"** line (`Checker.failureParts`). The existing plain-English error explanations are still shown underneath. A raw traceback is never shown (a failed test's output ends with the one error line only).
- **A matched misconception comes first.** If the attempt matches a misconception, its `explanation` is the main message, above the category message.
- **Every failed test, from the first check,** the example or a hidden one, shows the input used, the expected output and the student's output, each on its own labelled line ("Input", "Expected", "Your output"), with "(no output)" when nothing was printed (`TaskView.testResultsHtml`). This is the same in practice, placements, endless mode and assignments, and for every task type that is run (write, fill in the blanks, Parsons). If the program stopped with an error, "Your output" shows what it printed and then the error line (for example "ZeroDivisionError: division by zero (line 3)", or "Stopped: it ran for too long."), with the plain-English explanation under it. A test that never ran (an earlier one was stopped) says so. The details come from the check's own run; the code isn't run again. A program using `random` is seeded from each test's own inputs (harness.py), so the input shown is exactly what that run was given.
- **A passed test** shows only "Hidden test 2 passed" (or "Example test passed"), so the full set of tests stays hidden. The category message itself still says nothing about a hidden test ("…didn't print the right thing for one of the hidden tests"); the details are in the list under it. A syntax error is explained once, with no test list (no test ran). The recursion check and the Parsons "line not needed" check fail with every test passed, so they show their own message and no failed tests. The attempt log still records the failing test's details for the teacher.
- **Empty answers count.** Checking an empty answer is now a failed `NO_ANSWER` attempt instead of being blocked. A fill task with *some* blanks empty is still blocked with "Fill in every blank".
- **What's stored.** With each failed attempt the app stores the category and details, the student's code, the output of the failing test (code and output cut to 2000 characters), that test's inputs and expected output, and any misconception matches.
- **`OTHER_ERROR`** was added to the 8 categories in the brief, for runtime errors that aren't `NAME`, `TYPE` or `TIMEOUT`.

### Misconceptions

`misconceptions.json` holds a fixed list of 79 misconception ids, each with a plain-English name, a short description (for teachers) and an `explanation` for students: 2 or 3 sentences saying what the mistake is and what to try next, without giving the answer.

- **Selection, maths and variables:** `EQUALS_VS_DOUBLE_EQUALS`, `SEPARATE_IF_VS_ELIF`, `BOUNDARY_LT_VS_LTE`, `GT_VS_GTE`, `MISSING_ELSE`, `INPUT_NOT_INT`, `PRECEDENCE`, `INT_DIV_VS_DIV`, `STRING_PLUS_INT`
- **Loops:** `LOOP_NO_UPDATE`, `LOOP_TEST_ONCE`, `LOOP_ZERO_RUNS`
- **Count-controlled loops (new):**
  - `RANGE_STOP_EXCLUSIVE`: thinks `range(1, 5)` includes 5
  - `RANGE_START_DEFAULT`: thinks `range(5)` starts at 5 (or at 1) rather than 0
  - `LOOP_VAR_ASSIGNED_IN_BODY`: changes the loop variable inside a `for` loop and expects that to change the loop
  - `NESTED_LOOP_WRONG_INNER`: the inner loop runs the wrong number of times, or the outer variable is reset inside it
- **Data types and casting (new):**
  - `INT_OF_DECIMAL_STRING`: casts text like `"3.5"` with `int()`, which stops with a `ValueError` (`float()` is needed)
  - `BOOL_CAST_TRAP`: expects `bool("False")` or `bool("no")` to be False, but any non-empty text is True
- **Strings, Random and Lists (new):**
  - `INDEX_FROM_ONE`: counts positions from 1 (`[1]` for the first item, `[len()]` for the last, or 1 added to `find()`), in Strings and Lists
  - `SLICE_END_INCLUSIVE`: expects a slice such as `[0:3]` to include index 3
  - `STRING_METHOD_NOT_SAVED`: expects `text.upper()` or `text.replace(...)` on its own line to change `text`
  - `RANDINT_STOP_EXCLUSIVE`: treats `randint()` like `range()`, for example `randint(1, 7)` for a dice
  - `RANDOM_STORED_ONCE`: expects a stored random number to change each time it's used, for example a roll made once before a loop
  - `APPEND_ASSIGNED`: writes `items = items.append(x)`, which leaves `items` as `None`
- **Functions, File handling and 2D arrays (new):**
  - `FUNCTION_NOT_CALLED`: defines a function but never calls it (or writes its name without brackets)
  - `ARGUMENT_IN_QUOTES`: passes `"name"` instead of the variable `name`
  - `RETURN_MISSING_NONE`: forgets `return`, so the call gives back `None`
  - `PRINT_INSTEAD_OF_RETURN`: prints the answer inside the function instead of returning it
  - `RESULT_NOT_STORED`: calls a function that returns a value but doesn't store the result
  - `WRITE_MODE_OVERWRITES`: uses mode `"w"` to add to a file, which empties it
  - `NEWLINE_NOT_WRITTEN`: expects `write()` to start a new line
  - `LINE_NEWLINE_KEPT`: uses a line read from a file without `strip()`, so its `\n` is still on the end
  - `ROW_COL_SWAPPED`: uses `grid[col][row]`, or reads down the columns instead of along the rows
  - `ROWS_COLS_LEN_MIXED`: mixes up `len(grid)` (rows) and `len(grid[0])` (columns)
- **Validation and Authentication (new):**
  - `AND_OR_CONFUSED`: joins two parts of a check with `and` where `or` is needed, or the reverse
  - `REASK_CONDITION_UNCHANGED`: asks again inside a `while` loop but stores the answer in another variable, so the condition never changes
  - `ISDIGIT_NEGATIVE`: expects `.isdigit()` to accept negative numbers or decimals
  - `IN_NOT_EQUALS`: compares with a list of allowed values using `==` instead of `in`
  - `EMPTY_AFTER_CAST`: casts with `int()` before checking for an empty answer
  - `USERNAME_CASE_MISMATCH`: compares usernames without allowing for capital letters
  - `ATTEMPTS_NOT_COUNTED`: never increases the failed-attempt counter (for example writes `failed + 1` on its own)
- **Searching and sorting (new):** `LINEAR_NOT_FOUND_MISSING`, `LINEAR_STOPS_EARLY`, `BINARY_UNSORTED`, `BINARY_BOUNDS_NOT_UPDATED`, `BINARY_MID_FLOAT`, `BUBBLE_RANGE_OFF_BY_ONE`, `BUBBLE_SWAP_NO_TEMP`, `INSERTION_OVERWRITES`, `INSERTION_KEY_NOT_KEPT`, `MERGE_ITEMS_LOST`, `MERGE_NO_COMPARE`
- **A-level programming techniques (new):**
  - `RECURSION_NO_BASE_CASE`: a recursive function with no base case, or one its calls never reach (it ends in a `RecursionError`)
  - `GLOBAL_KEYWORD_MISSING`: changes a global variable inside a function without `global`
  - `LOCAL_THOUGHT_CHANGES_OUTSIDE`: expects a parameter or local variable given a new value inside a function to change the one outside
  - `LIST_COPY_ASSUMED`: expects a list or object passed in, or assigned with `b = a`, to be a copy
  - `SELF_MISSING`: leaves `self` out of a method, or out of `self.name` inside one
  - `ATTRIBUTE_NOT_STORED`: stores a value in a local variable instead of an attribute (`name = name`)
  - `METHOD_NO_BRACKETS`: writes `obj.method` instead of `obj.method()`
  - `GETTER_BYPASSED`: reads or changes a private attribute directly, skipping the setter's check
  - `SUPER_NOT_CALLED`: a subclass's `__init__` doesn't call `super().__init__(...)`
  - `OVERRIDE_WRONG_VERSION`: expects the parent's version of an overridden method to run (or names the override differently)
  - `FIRST_ERROR_IGNORED`: looks at a later line instead of the first error
  - `WRONG_LINE_FIXED`: changes the line where a wrong value shows, not the line that causes it
- **A-level data structures (new):**
  - `TUPLE_CHANGED_IN_PLACE`: assigns to one field of a tuple (a `TypeError`) instead of making a new tuple
  - `RECORD_FIELD_WRONG_INDEX`: reads the wrong field of a record (often counting from 1)
  - `TUPLE_UNPACK_ORDER`: unpacks a tuple, or builds one, with its fields in the wrong order
  - `STACK_POP_FROM_FRONT`: treats index 0 as a stack's top (`pop(0)`, `stack[0]`, `insert(0, ...)`)
  - `QUEUE_REMOVE_FROM_BACK`: takes items off the back of a queue (`pop()`, or `queue[rear - 1]`)
  - `POP_EMPTY_NOT_CHECKED`: pops a stack or queue without checking it has items (an `IndexError`)
  - `LINKED_LOST_REFERENCE`: cuts off the rest of a linked list (a new node's `next` not set first, or `head` walked along)
  - `LINKED_STOPS_EARLY`: loops `while cur.next != None`, leaving out the last node
  - `LINKED_HEAD_NOT_UPDATED`: adds or removes the first node without moving `head`
  - `HASH_NO_MOD`: works out an index without `% size` (or probes with `index + 1`)
  - `HASH_COLLISION_OVERWRITES`: stores a key without checking its slot, so a collision loses a key
  - `HASH_SEARCH_STOPS_AT_HOME`: searches only a key's home slot, missing a key moved along by probing
  - `CUBE_INDEX_ORDER`: writes a 3D array's indexes in the wrong order
  - `CUBE_WRONG_LEN`: takes the length of the wrong level (`len(cube)` for the rows or columns)
  - `CUBE_SHARED_ROWS`: builds rows with `*` or appends the same row twice, so they are one shared list

`LOOP_ZERO_RUNS` now also covers a `for` loop over an empty range, such as counting down with a positive step.

- **A task names up to 3 misconception ids in its `tags`.** Ids are the only all-capitals tags. Other tags are lower case, so the old `BIDMAS` tag is now `bidmas`.
- **A task may have `buggy_variants`**: short programs that each show one misconception (`{ "misconception": "GT_VS_GTE", "code": "…", "outputs": [...] }`).
- **How matching works.** When an attempt fails, the student's result on the first failing test is compared with each variant's result on the same test. A variant matches if both printed the same thing (ignoring trailing spaces) and ended the same way: no error, or the same kind of error (for example `TypeError:concat`, or a syntax error from `=` in a condition). Two runs that both went on forever also match, which is how `LOOP_NO_UPDATE` is found. If nothing matches, nothing is recorded: a misconception is never recorded without a match. `NO_ANSWER` attempts are never matched.
- **Variant outputs are worked out in advance.** `node tools/build-variants.js` runs every variant through `harness.py` on each of its task's tests and stores the results in `outputs`. The app and `recheck.py` compare against these stored outputs, so their results are identical. **Run it after adding or changing a variant or a task's tests.** The test script fails if the stored outputs are out of date.
- **Coverage now:** 646 tasks have misconception tags and buggy variants (756 variants in total):
  - **43 of the 232 placement tasks**, all in the first seven units. By rule, the placement tasks of every unit from Strings on have no buggy variants, so the 189 without variants are those 176, plus:
    - 7 Output and sequence tasks and 1 Variables task, whose ideas (`sep=`, `end=`, the order of statements, reassignment) have no id in the list yet
    - `for-P7a` (looping over a string), which has no matching id
    - 4 Data types tasks (`types-P2a`, `types-P2b`, `types-P7b`, `types-P7c`), whose mistakes (`/` giving a float, `*` on a string, a forgotten line) have no id
  - **596 of the 1191 bank tasks**, in every unit except Output and sequence (none): for example 14 in Selection, 29 in Count-controlled loops, 38 in Validation, and 11 to 23 in each searching and sorting and A-level unit.
  - **Rules:** every id has variants on at least 3 bank tasks. Every id used in the loops units has variants on at least 3 bank tasks within those two units.
  - **Template variants:** a variant made from a bank task keeps its buggy variants, and their outputs are worked out when the variant is made (by running them), so mistakes on variants are matched too. The hand-written templates (Endless mode's single-unit and combined templates, write-from-scratch) have none.

All values are named constants at the top of `app.js`:

| Constant | Default | Meaning |
|---|---|---|
| `START_LEVEL` | 1 | Level a unit starts at when there is no placement result (a unit with no placement test, or a reset before placement) |
| `MAX_HINTS_FOR_A_STRONG_PASS` | 1 | A pass only counts towards moving up if it used this many hints or fewer |
| `PASSES_IN_A_ROW_TO_LEVEL_UP` | 2 | Strong passes in a row for a normal move up |
| `NORMAL_LEVEL_STEP` | 1 | Levels gained by a normal move up |
| `FAST_RUN_LENGTH` | 5 | Strong passes in a row for a fast move up |
| `FAST_MIN_DIFFERENT_SKILLS` | 3 | Different skills those tasks must cover |
| `FAST_LEVEL_STEP` | 2 | Levels gained by a fast move up |
| `FAILS_IN_A_ROW_TO_LEVEL_DOWN` | 2 | Fails in a row that move the student down |
| `HINTS_ON_ONE_TASK_TO_LEVEL_DOWN` | 3 | Hints on one task that move the student down |
| `DOWN_LEVEL_STEP` | 1 | Levels lost by a move down |
| `RECOVERY_WINDOW_TASKS` | 3 | Tasks after a level increase in which 2 fails cause a recovery drop |
| `RECOVERY_CEILING_TASKS` | 5 | Tasks for which the ceiling lasts |
| `SECURED_PASSES_IN_A_ROW` | 2 | Passes in a row on tasks with a skill to secure it |
| `SECURED_MAX_HINTS` | 1 | Hints allowed on each of those passes |
| `SCRATCH_EVERY_N_TASKS` | 3 | After completing a unit, how often a from-scratch task comes up at Level 10 |
| `ENDLESS_COMBINED_CHANCE` | 0.35 | Chance of a combined task in Endless mode with 2+ units ticked |
| `MAX_HINTS_PER_TASK` | 3 | Hints available on a task |
| `RUN_TIMEOUT_MS` | 5000 | How long a run may take before it is stopped |
| `PLACEMENT_LEVELS` | 2, 5, 7, 9 | Levels of the placement tasks, in order (a pass moves to the next one; a fail gets a similar task at the same level) |
| `PLACEMENT_TASKS` | 4 | Tasks in every placement test |
| `PLACEMENT_ATTEMPTS` | 2 | Checks allowed on each placement task (2 wrong = failed) |
| `BUTTON_JUMP_LEVELS` | 1 | Levels moved by "This is too easy" / "This is way too hard" |
| `SHOW_HOW_AFTER_FAILS` | 2 | Failed attempts on one task before "Show me how" is offered |
| `MAX_NEW_VARIANT_TRIES` | 40 | Draws to find a template variant that hasn't been passed |

## Expected output and example test

- **Every task except predict** shows a box labelled **Expected output** under its description. It holds the exact output the program should print for the **example test** (the task's first test), with that test's input. It is the same text the checker compares (`Checker.normalise`: trailing spaces and trailing blank lines are ignored). A task that prints nothing says "No output – the program should not print anything."
- The box also says how many **hidden tests** there are. Their inputs and outputs aren't in the box; a hidden test's input, expected output and the student's output are shown only after a check it failed (see [Automatic failure classification](#automatic-failure-classification)). **Run** uses the example test's input.
- **Predict tasks have no box**, because the output is the answer.
- What counts as a pass hasn't changed: every test, hidden or not, must pass.
- The box comes from `task-view.js`, which the practice page and the teacher's Task browser both use, so they always show the same thing.

## Printing: commas and casting

- **Commas, not +.** When a program prints several values, it uses commas in `print()`: `print("Total (£):", total)`. No task joins values with `+` and `str()` just to print them. Where the old output had no space (`Total: £6`), the line was reworded so commas still read well (`Total (£): 6`), and the tests were changed to match.
- **+ only for text that is built and stored.** Where a task builds text with `+` and keeps it in a variable (a message, a badge, a row of a grid), a hint says why, in plain words. The same goes for an `input()` prompt built with `+`, because `input()` takes only one piece of text.
- **Casting is named.** Every task that applies `int()`, `float()` or `bool()` to `input()` calls it *casting*: in the description when the task asks the student to do it, otherwise in a hint.
- **Two predict tasks show why:**
  - `out-L1e` shows that commas print a space between values, with a no-space wrong option.
  - `var-L2e` shows text being joined (`"4" + "5"` is `45`) next to cast values being added (`9`).
- `tools/archive/print-commas.js`, `tools/archive/print-commas-templates.js` and `tools/archive/casting-words.js` made these changes once. Each one checks that every changed solution still prints its expected output.

## Tutorial (`tour.js`)

A walkthrough over the real screen, one step at a time, on the student pages only (never the teacher view, teacher practice or a frame).
- **New students** (nothing started, nothing remembered in this browser) get the full walkthrough the first time the unit menu opens: signing in (backend mode) or choosing a unit (local mode), the quick check, the unit cards, the task, Run and Check my answer, hints, Show me how, the level buttons, freshness, My progress and Help. Each step rings the control it is about and scrolls to it; a step whose control is on the task page says so, and those steps run again, pointing at the real buttons, the first time the student opens a task.
- **Returning students** get a short reminder above the unit cards only when something is new for them: a new assignment, a unit whose quick check isn't done, a unit whose freshness has dropped to a new band, or a new unit. Each reminder has a link to the thing and Dismiss, and is shown once (at most 3 at a time; the rest on the next visit). A student who had already started a unit before this was added starts with everything counted as seen, so they get no flood of reminders and no walkthrough.
- **Help** (home page, and My progress, which links to `app.html#help`) opens the walkthrough from step 1 again.
- The card sits at the bottom of the screen (16px from each side, at most 28rem wide), never as a backdrop. Skip closes it at any step, Escape closes it, and the arrow keys move between steps. Closing removes everything it added and gives focus back.
- What has been seen is kept in this browser only, per student, under `pythonPractice.tutorial.<student id>`, with every storage error caught. If storage is blocked nothing opens by itself (it couldn't be remembered); Help still works.

### Teacher tour (`teacher-tour.js`, prompt 23)

The same overlay (`tour.js` `Tour.run`) on the teacher view: an overview step on the side menu, then one step for each page in the menu's order (Students, Homework, Assignments, Misconceptions, Leaderboards, Certificates, Reports, Task browser, Classes, Settings), each two short sentences pointing at that page's menu link (on a phone, at the closed menu's button).
- It opens by itself the first time the teacher view is shown on this browser (in backend mode, after signing in), and never again on this browser once it has been closed (Skip or Escape) or finished. That is kept under `pythonPractice.teacherTour`, with every storage error caught: if storage is blocked it never opens by itself.
- **Settings** has a **Replay tour** button that opens it from step 1.
- In local mode the steps for Homework, Assignments, Classes and Settings say that those pages need the server. Local mode hides Settings from the menu (review finding S10), so its step says to open `teacher.html#settings` to replay the tour.
- The student tutorial itself still never runs on the teacher view: `teacher.html` loads `tour.js` only for the overlay.

## OCR specification codes (prompt 28, teacher side only)

Each unit's OCR specification code, for teacher planning and inspection evidence. Students never see them, and no export uses them.
- **Data:** `curriculum-codes.json` is the one data file: the two specifications (J277, OCR GCSE (9–1) Computer Science, version 2.4; H446, OCR A Level Computer Science, version 3.0) and one entry per unit: `unit`, `specification`, `version`, `code` and `point` (the specification point). Trace tables has `closestMatch: true` (2.3.2, testing): trace tables aren't named in the specification. A feature test checks that every unit has exactly one entry and that every entry is a real unit.
- **Curriculum page** (`#curriculum`, in the teacher menu after Classes; local mode too): a table of every unit, grouped by block, with the unit name, specification and version, code and specification point; a search box that filters by unit name or code (for example "loops", "2.3.1", "H446 1.4.2"); and **Print the table**, which opens `curriculum-print.html`: the whole table on one A4 landscape page, with no menu or buttons. On a phone the table scrolls sideways inside its own box.
- **Students page:** under each unit's column heading, the code as a small grey label, such as "J277 2.2.1", named "Specification code J277 2.2.1" for a screen reader. It stays on one line within the column, so the table is no wider.
- `curriculum-codes.js` draws the table and the labels (from the JSON), for the Curriculum page, its print page and the Students page. Homework, Assignments, the exports and the student side are unchanged.

## Glossary (`glossary.html`, prompt 27)

The Python words used in the tasks and hints, each with a one-sentence meaning and a short example: 100 terms (Theo approved `glossary-draft.md`).
- **Content:** `glossary.json` is the one data file: each term has an `id`, the `term`, its `group` (one of the draft's 10), the `definition`, the `example` (code) and its `match` words. Change the content there; the page and the links follow.
- **The page:** every term A to Z under its letter (terms starting with a digit, "2D array" and "3D array", come first under 0–9), with its group as a small tag. A search box at the top filters as you type: a term matches when what is typed is the start of the term, or the start of any word in its definition; "No matching terms" when nothing does. Each example is a code block that wraps on a phone. It needs no sign-in and no server, so it works the same in local mode.
- **Links to it:** the student home page's menu and My progress (same tab), the practice page's side panel (a new tab, so the task stays as it is), and the teacher view's side menu. Its Back link goes to the page it was opened from on this site.
- **Links in tasks** (`glossary.js` `linkTask`, used by `app.js`): on the practice page, the first mention of each term in a task's description and hints opens its entry in a new tab (so the task and its code stay as they are). Only the description's first line is linked (the lines after it are usually what the program prints), and never a word in "double quotes", a call such as `range(`, or part of a name such as `self.name`. The code, the editor and the test results are never linked. A term whose word often means something else (a school class, a variable called key, a range of values, a return fare, a side length) links only in the units in its `units` list, and never in its `notUnits` (`glossary.json`). About 1,360 of the 1,661 bank tasks have at least one link. Without `glossary.json` the text shows as before.

## Teacher view

**Teachers start from the home page.** Its **New teacher** and **Returning teacher** buttons open `teacher.html#signup` and `teacher.html#signin`. The student pages (`app.html`, `practice.html`, `progress.html`, `endless.html`) have no "Teacher view" link, so a signed-in student is never pointed at it. A feature test checks that no student page, and no script one loads, links to it.

- **Backend mode:** `teacher.html` shows only the teacher sign-in form until a confirmed teacher signs in. A student who opens it sees that form and nothing else: no classes, no class data, and none of the student data cached in their browser. Their code and PIN don't work there, because students aren't Supabase users. A signed-in teacher sees only their own classes (row-level security). Teacher sign-up is still open, though: see Known limitations.
- **Local mode:** `teacher.html` has no sign-in. **Anyone who opens it can see all the data saved in that browser**: every student's name, levels, attempts and code. Removing the link only hides the page. This is a limit of local mode, not a security control.

`teacher.html` starts with the note "Data is stored in this browser only. Results from other devices won't appear here." (local mode). It warns when the browser's storage is nearly full (about 4 of the 5 MB a site may use). A **side menu** opens its pages, in this order (since 2026-11, review finding L1): Students, Homework, Assignments, Misconceptions, Leaderboards, Certificates, Reports, Task browser, Classes, Curriculum (since prompt 28) and Settings. Local mode hides Homework, Assignments, Classes and Settings (review finding S10). **These pages need the server (backend mode):** classes, teacher accounts, homework and assignments only exist there. In local mode their addresses (`#classes`, `#assignments`, `#settings`, `#homework`) still open the pages, which say why. Under 700px wide the menu is one closed button, **Menu: <page name>**, that opens the list; choosing a page or Esc closes it (review finding L8). Each page has its own address (`#classes`, `#students`, `#misconceptions`, …), and the old addresses still work (`#overview` opens Students; `#log` opens Reports; `#workshop` opens Misconceptions). In backend mode the class being looked at is chosen at the top, with who is signed in and Sign out.

**Export popups.** Each export button on the Reports page (Class scores, Full attempt log, Data dictionary, Levels table, Detail log, Workshop tables) first opens a popup: what the file contains, the file's first row as column and value pairs (the first 12 columns, shortened), and a Download button that makes exactly the same file(s) as before (`EXPORTS` in `teacher.js`). Esc or Cancel closes it.

**Boolean output.** The write tasks that print a Boolean they work out (`types-L8d`, `types-L9e`, `types-L9f`, `types-L10d`, `types-L10e`, `types-L10f`, `types-P9c`, `str-L8c`, `str-L10a`, `fr-L8c`) have an explainer, shown after a pass or the second wrong check: the output must be a Boolean value, not the text "True" printed with `print("True")`.

**Collapsible sections.** Each section heading (Teachers, Name and stage, Student logins, Import a full export, Delete this class, Secured score per unit, Exports, Level changes, This class, All my classes, Compare classes, and on the Misconceptions page Needs review, the misconception table, the unmatched attempts and the not-matched-yet list) is a button that collapses or expands that section, like the unit groups in the student view (`collapse.js`). Every section starts expanded, except Import a full export, Level changes and four on the Misconceptions page (Needs review since 2026-11, review finding S5), which start collapsed until they are opened (then remembered as `open:<id>`). The collapsed ones are remembered in this browser under `pythonPractice.teacherCollapsedSections`, separate from the student view's key. If storage is blocked, the sections still open and close but start expanded each time.

**Classes (`#classes`, backend mode)**

- **Create a class** with a name and a **stage**: KS3, GCSE or A-level (`classes.stage`, migration `0013_class_stage.sql`; classes made before it are GCSE).
- **Create several classes** (prompt 26): a stage and up to 10 class names, separated by commas or new lines (for example "11A, 11B, 11C"). Each is made exactly as **Create class** makes one (`class-create.js` `createClass`, which both use), so each gets its own class code and its own students list. A name listed twice, a name the teacher already has (ignoring capitals and extra spaces), a name over 100 characters, and any name after the tenth are refused, and listed with the reason. A summary shows each new class with its code. No server change: a class is made straight through Supabase, and row-level security only lets a teacher make classes in their own name (the row sent never has a teacher id).
- **Class code cards** (prompt 26): every class has **Print card**, and **Print all classes** prints every class, one per sheet. `class-card.html` shows one A4 portrait card per class: the class name and stage, the class code (large), the website address, four steps for students (1. Go to pythonsandladders.uk. 2. Choose 'New student'. 3. Type the class code above and your nickname. 4. Write down the code and PIN you are given. Keep them secret. Steps 2 and 4 since prompt 27, to match the landing page) and "If you forget your PIN, ask your teacher." It has no menu, links or buttons, and each card prints on its own page. The classes travel in the address's # part (never sent to a server). The website address is **pythonsandladders.uk** (no `https://`, as students type it), set once in `class-card.js` (`SITE_ADDRESS`). Local mode has one card, "This browser", which says it has no class code.
- The chosen class's **class code** (with Copy code) and end date; a shared class says only "Shared with you by" its owner (review finding S8); **Teachers** (the owner adds one with the **Add** button); **Rename** and **Save stage**. The stage decides which sections of the students' unit menu open by default (see [Class stage](#class-stage)). The Students page shows every unit, whatever the stage.
- **Student logins**: Show codes (logged), Copy codes, Reset PIN, Remove ("Remove Ada and all their data for good?"; "Delete" until 2026-11, review finding N10) and Refresh.
- **Import a full export**: its own section, closed at first (review finding L3).
- **Delete this class**, then **Create class** (near the end since 2026-11, review finding L3; with no class yet the page opens on it), and what is kept and for how long.

**Students (`#students`, the default)**

- The class code card (with Copy code), then a **summary strip** of nine tiles that count **units, not students**: one student's one unit counts once, and each tile reads "32 units"; then the **class average secured score per unit** (of the students who have secured it). The tiles are in two labelled rows (since prompt 25): **Freshness** (Secured, Fresh, Fading, Revisit soon: four tiles) and **Level** (Levels 1 to 3, 4 to 6, 7 to 9, Level 10, Placement to do: five tiles). On a wide screen each row fills the page's width; under 700px each row wraps two tiles to a line, in the same order, with no sideways scrolling. A label never breaks inside a word. Each tile's label is a chip in a colour the unit cells use, and says what it counts (also shown when you point at the tile):
  - **Freshness**, each secured unit by its own score: gold **Secured (100%)**, light blue **Fresh (90%)**, blue **Fading (80%)**, indigo **Revisit soon (under 80%)**;
  - **Level**, each placed unit that isn't secured, by its level: red **Levels 1 to 3: still learning**, amber **Levels 4 to 6: still learning**, green **Levels 7 to 9: still learning**, light green **Level 10: not secured yet**;
  - grey **Placement to do**: a unit started whose quick check isn't finished. A unit not started is in no tile. The tiles count every cell in the tables below (every unit shown, in or out of the class's stage, for the whole class whatever the name filter shows), by the same rule the cells use (`teacher-data.js` `cellTileOf`). Until 2026-12 the tiles counted students by their average.

  A unit that isn't secured never counts as 0% or red for that reason. (The class scores export keeps its RAG column: green, amber or red by the same averages.)
- **The blocks**: every unit is shown, for every class, in one collapsible block per group of units: Programming fundamentals, Advanced programming, Validation, Searching and sorting, A-level: Programming techniques and A-level: Data structures. Each block holds one table. Its heading button says **Hide** or **Show** and opens or closes the block. All start open; each teacher's closed blocks are remembered in this browser under `pythonPractice.teacherCollapsedSections` (the same key and `collapse.js` as the page's sections; ids `ov-<group>`), and sorting doesn't reopen them (nor does it when storage is blocked: a redraw keeps the blocks closed on the page). Until 2026-11 the buttons changed but the tables stayed on show: the block's `display: grid` beat the browser's own `[hidden]` rule. `styles.css` now has `.overview-block > .group-body[hidden] { display: none; }`.
- **The tables**: two rows per student, one column per unit, plus the student's average (of their secured units; with none secured, their average level in its colour). The **Freshness** row shows the [secured score](#secured-score) and its label in its colour (or Not secured yet, or grey **Placement to do**). The **Level** row shows the level (blue **Placement to do** until the quick check is finished), the placement result, **★ Complete** once a level 10 task is passed, and the flags. The student's name is one cell across both rows.
- **Averages count only the class's stage's units** (since 2026-11, review finding B1): `teacher-data.js` `studentAverage` is the one rule, used by `scoreTable` for the Students table's Average column, the class averages per unit, the teacher's student page and the Class scores export; Compare classes counts each class's own stage's units ("Not in this class's stage" otherwise). Units outside the stage still show as columns on the Students page, but they don't change any average. So a GCSE class student with Output at 70% and Recursion (A-level) at 100% has an average of 70% everywhere. Students' own pages show no average.
  - **One table per group of units** (the curriculum's groups, with A-level split into its two parts), with every unit of the group as a column, in the order of `UNITS` (Validation: Validation, the five check units, Authentication, Debugging (GCSE), Trace tables). Every student in the class is a row in every table.
  - **Side scrolling**: a table wider than its block scrolls sideways inside its own wrapper (`.overview-wrap`, `overflow-x: auto`); the page itself never scrolls sideways (the grids around the tables use `minmax(0, 1fr)`). The **Name** and **Row** columns (the second was headed "Shows" until 2026-11, review finding N17) are `position: sticky` on the left, so the name stays in view at every scroll position while the units scroll under them. The wrapper is a named region a keyboard can focus and scroll with the arrow keys. Each unit column is at least `--ov-unit` wide (8.5rem; 7rem on a phone) and long unit names wrap in their cell. On a phone the fixed columns are narrower, so one whole unit column fits beside the name at 390px. After a sort, each table keeps how far it was scrolled.
  - Sorting by any table's column heading sorts every table; clicking it again reverses it. A unit column sorts by the secured score (then the level). Built in `teacher-data.js` (`overviewTablesHtml`).
  - **Not secured yet**: a placed unit that isn't secured shows its level in the level's colour, "Level 8", never 0%: levels 1 to 3 red, 4 to 6 amber, 7 to 9 green, 10 light green. The student's page shows it the same way, with a bar for the level.
  - **"Placement to do"** (grey in the Freshness row, blue in the Level row; called "Not placed yet" until 2026-11, review finding N2, so a teacher sees one phrase everywhere: on the Students page, the student's page, the summary tile and the Class scores export): a unit the student has started but whose placement test isn't done yet (its placement record is still pending or in progress, the same rule as the app's). It has no score or colour, and doesn't count in the student's average, (it counts in the grey tile) or the class averages. A unit with no placement test (the searching and sorting units), or one started before placement existed, counts as placed.
  - **"Placement to do" instead of a level** (since 2026-11, review finding B3): while a unit's quick check isn't finished, every place that would show its level shows "Placement to do" instead: the student's unit card (blue chip), My progress, Endless mode, the practice page's side panel, the Level row here (the same blue chip), the teacher's student page, and the level cells of the Class scores and Levels table exports. One rule and one wording, in `secured.js` (`placementToDo`, `PLACEMENT_TO_DO`, `levelText`), which app.js `needsPlacement` and teacher-data.js use too. Only the display changes: the saved level, the placement and the stored data don't. A unit with a level but no quick check on record (started before placement existed) still shows its level.
  - **Flags: the student's own button presses**, each with a tooltip and the time of the newest press under it (from the unit's `buttonsUsed` and the button log, which the app already records; no new record). Each button moves the student one level (`BUTTON_JUMP_LEVELS`). They replace the earlier "Too easy used" and "Too hard used" badges, which showed the same presses.
    - **Too easy** (green): the student pressed "This is too easy" in this unit. "It moved them up one level. Check that their level is right."
    - **Way too hard** (red): the student pressed "This is way too hard" in this unit. "It moved them down one level. Check that their level is right."
- Select a column heading to sort (unit columns by secured score); select it again to reverse. Filter by name. Select a name to open that student.
- The old "2+ fails in a row" panel is gone. How many fails in a row a student has is still on their own page and in the levels export, but it is never a flag or a colour.

**One student (`#student=<id>`)**: a back link, then **Reset placement** (for a unit the student has started; review finding T3), and in backend mode **Reset PIN**, **Rename** (teacher-api `rename_student`, with the same nickname rules and word filter as joining) and **Remove student**. A student can also change their own nickname on their home page (backend mode): **Change my nickname** asks for the new nickname and their PIN, and student-api `rename_me` checks the PIN as signing in does (5 wrong in a row lock the account for 15 minutes) and the nickname with the same rules and word filter as joining. Then the secured score per unit as a bar with its label (one grey "Placement to do" chip until its placement is done), the button flags with the time of the newest press, the number of fails in a row (as text), and the newest 30 attempts: the task (a link to it in the Task browser), the result, the time, the hints used, which test failed, and the misconception matched. The full log of every attempt is only in the export.

**Progress summary** (prompt 25, on the student's page above the secured score per unit; nowhere else): four figures, with one line under them, "Based on first passes. Repeat passes are not counted." The rules are in `homework.js` (`firstPasses`, the homework rule's "first pass ever", and `progressSummary`), so the counts match the homework card.
- **First passes this week:** tasks passed for the first time ever (any phase), in the current UK week, Monday to Sunday.
- **Average first passes per week:** every first pass so far, divided by the number of weeks from the week of the student's first attempt to this week, both counted; a week with no first passes counts as zero. One decimal place.
- **Average homework completion:** for each homework set for the class on or after the day the student joined (prompt 26; `homework.js` `homeworkSinceJoined`, one rule for the server and local mode), the student's "done" by the homework rule (as on their card, at most its task count) as a percentage of its task count, then the average, as a whole percentage. "No homework set since they joined" when there is none. The join date is the student's `students.created_at` (when they joined with the class code, or were imported); in local mode, when this browser first saw the student (`created` in `pyPractice.students.v1`), though local mode has no homework.
- **Last active:** the date and time (UK) of the student's most recent attempt, or "Not active yet".
- Backend mode: teacher-api `student_progress_summary { student_id }` (`homework-server.js` `progressSummary`) works them out from the stored passes, attempt times, paste flags and homework. Any teacher on the class (owner or co-teacher); anyone else gets the same 404 as a student who doesn't exist. The reply has only the four figures. Nothing is stored. Local mode: the same rule on this browser's attempts, with "Homework is not available in this browser".
- Example (now Wednesday 18 November): first attempt Monday 26 October; first passes on 27 and 28 October, 5 November, 16 and 17 November, and a repeat pass on 16 November. That is 2 this week, and 5 first passes over 4 weeks (26 October, 2, 9 and 16 November; the week of 9 November had none) = 1.3 a week. Homework of 3 tasks with 1 done (33%) and of 2 tasks with 2 done (100%) gives 67%.

**Assignments (`#assignments`, backend mode)**: see [Class assignments](#class-assignments-backend-mode). The form also has a builder, **Tasks from one unit, spread across the levels**: choose a unit, how many tasks (1 to 10, 5 at first) and a level range (from 1 to 10 at first), and **Build the list** fills in practice tasks from that unit only (never placement tasks, never one twice), spread evenly from the lowest to the highest level chosen (`teacher-data.js` `spreadLevels`: 5 across 1 to 10 gives levels 1, 3, 5, 7 and 10). A level with no task left uses the nearest level that has one, noted next to the task. It replaces the list. Each task then has **Change** (another practice task of the same unit and level that isn't in the list, or a note that there is none) and **Remove**, and **Add a task from the unit** adds one more, up to 10. The task ids box still works as before (type or paste ids, and the Task browser's "Add to the assignment"). Each assignment lists its tasks.

**Reports (`#reports`)**

- **Exports**: one short line, then each export's description under **How it works** (closed at first; review finding S11):
  - **Class scores (CSV)**: `python-practice-class-scores-<date>.csv`, each student's average and each stage unit's secured score, label and level.
  - **Full attempt log (CSV)**: `python-practice-full-data-<date>.csv` with every attempt, skip, use of "Show me how", level change, button use and placement result (and reset) for the whole class, one row each, with `data-dictionary.csv`. Two columns were added at the end: `hint_type` and `variant_fingerprint`. Then `assignment_id` was added after them, with the new `phase` value `assignment` (backend mode). Every earlier column and value is unchanged. The `record_type` column says which. The browser may ask before allowing two downloads.
  - **Data dictionary**: `data-dictionary.csv` on its own. It explains every column and every coded value (record types, failure categories, error kinds, level-change reasons and misconception ids) in plain English, so an AI tool can analyse the data without other context.
  - **Levels table**, **Detail log** and **Workshop tables (CSV)**: the three exports the old pages had, with the same columns (the levels table uses the Students page's name filter; the detail log has every row, including code and output).
  - With a name in the Students page's filter, the Levels table popup says "Only students whose name matches ... are in this file, because of the name filter on the Students page." (review finding B7). The file is unchanged.
- **Level changes**: its own section, closed at first (the "All level changes" fold inside Exports until 2026-11, review finding L6): every level change, newest first, with the reason.
- **Compare classes** moved to the Leaderboards page, under All my classes (review findings L6 and T4). The line pointing to the Misconceptions page is gone (review finding S12).

### Misconceptions page

`#misconceptions` (the old `#workshop` opens it), between Assignments and Leaderboards in the side menu. It opens on **All units** (review finding L7). Where the class goes wrong, to help plan small-group workshops.
- **Unit picker**: the units of the class's stage (`curriculum.js` `stageUnits`), the first one by default, then **All units**.
- **Most-failed tasks** for that unit, this class's students only: up to 10 tasks, each with its failed attempts out of all attempts, the failure rate, the most common failure type (by its plain name, such as "Wrong output"; the exports keep the codes, review finding N11) and the top misconception (or "none matched"). Every task name opens that task in the Task browser, ready to try. A unit with no failed attempts says so.
- **Needs review**: failed attempts from the last 30 days that match a newer rule (`rules-review.json`, see [Adding misconception rules each term](#adding-misconception-rules-each-term)). Each shows the rule's name, the task, the student's nickname, the date and the student's code if it is still stored (only the code the attempt stored; nothing pasted is ever kept). It is worked out each time the page opens, never stored: local mode from this browser's records, backend mode from teacher-api `review_candidates_for_class` (the class's failed checks on the rules' tasks in the last 30 days, for any teacher on the class, owner or co-teacher), matched on the page by `review-rules.js` with the app's own `Checker.matchMisconceptions`. Only attempts that matched no older misconception, never a `WRONG_ERROR_KIND` (or `NO_ANSWER`) one, and only on the rules' own bank tasks.
- Then three sections, collapsed until opened (remembered in this browser): the **Misconception table** (for each misconception matched, in every unit: the attempts matched, students affected, the tasks it shows up in, the failure rate on those tasks and the students); **Failed attempts with no match, by task**, with **Needs review** (how many of the task's unmatched attempts a newer rule now matches; also the `needs_review` column of the Workshop tables export) and **View** (the code and output side by side); and **Not matched yet**, the misconceptions no student in the class has shown yet ("No failed attempts yet." while the class has none, review finding S6).

#### Adding misconception rules each term

The Workshop's unmatched attempts show mistakes the 79 misconceptions in `misconceptions.json` don't cover yet. Each term, new rules for them are added like this. **Every rule is checked and approved by Theo before it goes live.**

1. **Export** the Workshop tables (Reports, **Workshop tables (CSV)**) and the unmatched examples (Misconceptions page, **Failed attempts with no match, by task**, **View**). Send the unmatched examples to Claude.
2. **Claude drafts one rule for each example**: a name, a description, and the rule itself as buggy programs (the same form as the bank tasks' buggy variants), with at least 3 examples on 3 or more bank tasks.
3. **Theo checks and approves each rule.** Nothing goes further until he has.
4. **Claude Code adds the approved rules** to `rules-review.json` (each with an id starting `rev-`, the date added and the term), runs `node tools/review-rules.js` (it works out each example's outputs and checks the rule), adds a line for each rule to `misconception-changes.md`, runs the tests (`tests/validate.js` checks every rule as it checks `misconceptions.json`), and syncs the site.
5. **Publish the site.** No Supabase command is needed: the rules are a file on the website, and the Needs review list is worked out on the page.

A new rule also covers the **last 30 days** straight away: the list is worked out from the stored attempts each time the page opens, so this month's matching attempts show up as soon as the site is published. Older attempts can't be matched, because the server clears an attempt's code and output after 30 days (and local mode uses the same window).

The rule format: `{ "id": "rev-…", "name", "description", "added": "YYYY-MM-DD", "term", "variants": [{ "task": "<bank task id>", "code", "outputs" }] }`. A variant matches a failed attempt on its own bank task when the attempt's result on its failing test is the variant's (`Checker.matchMisconceptions`, the same matcher as every other misconception). Template variants (task ids with `#`) have other test values, so a rule matches attempts on its bank tasks only, and trace table tasks aren't supported (their tables, not their output, are matched).

**Task browser (`#tasks`, or `#tasks=<task id>` to open a task)**

- A search box finds a task by its id (`var-L9d`, in any case; an old id from `former_ids`; a template variant id like `d-var-L9d#123`; or an id with a number on the end like `var-l9d-2`) or by words in its title.
- The task opens in **the student's own practice view** (`practice.html?preview=<task id>`, in a frame): the code editor, Run, the same output and feedback. **Hint (free)** and **Check answer** can be used as often as the teacher likes; **Show solution** opens the model solution below. **Teacher practice is never recorded**: `app.js` `stopRecording` replaces every Store function that writes before the page reads anything, so no attempt, pass, progress, level change, button use or event is saved in the browser or sent to the server, and the page only runs inside `teacher.html`. A feature test calls every Store function after `stopRecording` and checks nothing was saved.
- Below it: the question as students see it, the starter code, the **Expected output** box, every test (teacher only), the hints, the explainer and the **model solution** behind a Show / Hide button. In backend mode, while an assignment form is open, **Add to the assignment** adds the task to it.
- The model solution is in `task-browser.js`, which only `teacher.html` loads, so no student page ever shows one.

**Settings (`#settings`, backend mode)**: **Change password**: the current password (checked by signing in with it again), then the new one twice. Sign-up asks for the password twice as well.

### Secured score

`secured.js` works out a unit's secured score from the student's attempts. The teacher view (`teacher-data.js`) and the student view (`home.js`) both use it, so they always agree.

- A **level 10 pass** is a pass in endless mode, or a pass of a level 10 task on the ladder, with **no hints** (the attempt's hints count is there and is 0) and **not after "Show me how"** on that task (the attempt then has `hint_type` `show-me-how`; attempts recorded before this have none and count as before). Placement and assignment passes don't count.
- **Two** level 10 passes give **100%** (Secured). Before that the unit isn't secured: once its placement is done, the teacher's table shows its level in the level's colour, "Not secured yet"; before its placement it is grey, "Placement to do".
- The score is counted in **full days since the last level 10 pass**, and drops in **weekly steps of 10 points**, never below the **floor**. One more level 10 pass brings it back to 100%.

  | Days since the last level 10 pass | Score (first time, floor 50%) |
  |---|---|
  | 0 to 6 | 100% |
  | 7 to 13 | 90% |
  | 14 to 20 | 80% |
  | 21 to 27 | 70% |
  | 28 to 34 | 60% |
  | 35 or more | 50% (the floor) |

  With a higher floor (after coming back to 100%) the score stops at that floor instead.
- The floor is 50% the first time the unit reaches 100%, and 10 points higher each time it comes back to 100% (60%, 70%, 80%, 90%), up to **100%** after five returns: from then on the unit stays at 100%. A pass while the score is still 100% keeps it fresh but doesn't raise the floor. Every score is a multiple of 10, so no unit ever shows 95%.
- **"Unit secured at 100%" pop-up** (practice page): after a pass in practice or endless mode that takes the unit to 100% (the second level 10 pass, or a return to 100%), worked out by `secured.js` from the attempts before and after the pass (`reachedFullSecure` in `app.js`). On the unit's ladder it says "You've passed this unit's level 10 challenge with no hints. You can move on, or keep practising this unit." with **Back to units** (the home page) and **Keep practising** (closes it; Esc does the same). In endless mode the last sentence is "…or keep practising in endless mode." and the second button is **Stay in endless mode**. It's a dialog (`role="dialog"`, `aria-modal`, labelled by its heading, which gets focus; neither button is the default), focus stays inside while it's open, and goes back to the task when it closes. It opens after the pass is saved and is never saved itself, so a reload doesn't show it again. Never in placement, assignments or teacher practice, and not for a pass while the unit is already at 100%.
- Two colour ramps (`secured.js`, used by both views), each colour always shown with its label:
  - **Freshness ramp**, a secured unit: gold, glowing, **100% Secured**; light blue **90% Fresh**; blue **80% Fading**; indigo **50–70% Revisit soon**. A secured unit never falls below 50%, so this ramp has no red. An average of several units (teacher view) can fall between these and takes the band below it (for example 95% is Fresh, 85% Fading).
  - **Level ramp**, a placed unit that isn't secured yet ("Level N"): red **levels 1–3**, amber **4–6**, green **7–9**, light green **10**.
  - Before its placement is done a unit says **Placement to do** in the teacher view (grey for Freshness, blue for the level) and on the student's unit card (a dashed blue outline).
- In the student view a secured unit glows gold at 100% and shows its colour and label as the score falls; a placed unit that isn't secured shows its level in its colour. A unit with a level 10 pass that isn't secured yet keeps its "★ Level 10 passed" note. Both pages have a colour key.

### Points and leaderboards

One rule, in `secured.js` (`studentPoints`, `boards`), used by the student page, the teacher view and the server (`supabase/functions/_shared/points.ts` loads `secured.js` and `curriculum.js` themselves, and `points-server.js` does the work: a plain script the Node tests run too).

- **Per unit, up to 300 points:**
  - **Secured points, up to 200:** 2 for each percent of the unit's secured score. 100% gives 200, 50% gives 100. A secured score never falls below 50%, and anything under 50% would count as 50%, so a secured unit is worth at least 100. A unit that isn't secured, or isn't placed, gives 0.
  - **Level points, up to 100:** 10 for each level of a placed unit, so level 10 gives 100. Not started, or its placement still to do: 0.
- **A student's total** is the sum over all 40 units, whatever the class's stage (as on the Students page): at most 12,000. Every maximum and percentage uses the number of units in `curriculum.js`, never a fixed number, so adding a unit (Debugging (GCSE) made it 40) changes them by itself.
- **Most improved** is the gain over the last 14 days: today's total minus the total 14 days ago. The total 14 days ago is worked out from the saved records, with no snapshot table: the secured score at that moment (`score()` with that time, so the weekly drop is counted to then) and the level from the level changes and placement results (`levelAt`). A unit with no placement test counts as placed from the student's first record in it.
- **Two more totals, on top of the 300 a unit** (prompt 23, 2026-11). Both are worked out from the attempts already stored, like the certificates and the 14-day board: no new table, column or migration.
  - **Re-secure bonus:** 10 points each time a unit drops and the student brings it back to 100% (`Secured.stars`: `score()`'s `timesAt100` − 1, at most 5 stars), so at most 50 a unit (`resecureBonus`). Five stars is the moment the unit's floor reaches 100%. The secured and level points don't change, and stars don't change certificates.
  - **Programme points:** a programme is a level 10 write task (type `write` or `scratch`, "write from scratch") passed in endless mode. Only its first pass counts (the same programme is the app's `fingerprintOf`: a made-up variant's fingerprint, or the task id); a repeat earns nothing. Its points are 50 less 10 for each hint used on that pass, "Show me how" counting as one, and never under 10 (0 hints 50, 1 40, 2 30, 3 20, 4 or more 10). Time isn't counted (`Secured.programmes`).
  - **Combined total** = secured + level + programme points + re-secure bonus. It ranks the **Most points** board and is shown as a number only, such as "12,400" (since prompt 24: programme points and the bonus have no limit, so the combined total has none). The notes still give the 300-a-unit maximum ("12,000" for 40 units), and the **%** column is still the combined total out of it, so it can go past 100% (for example "103.3%"). **Most improved** is unchanged: the 14-day gain of secured and level points.
  - **Stars** show on each placed unit's card: five outlines, one filled for each star, read out as "3 of 5 stars" (`Secured.starsHtml`), on the home page, My progress and the teacher's student page. My progress, the student's Leaderboard page and the teacher's student page say how many programmes the student has completed ("12 programmes completed").
- **Percentage** (for comparing classes): combined points ÷ (300 × units) × 100, one decimal place. For example 6,000 points over 40 units is 6,000 ÷ 12,000 × 100 = 50.0%, and a gain of 240 points is 2.0%.
- **Students** (backend mode only): a **Leaderboard** button next to My progress opens `leaderboard.html`: their own points (secured, level, programme points, re-secure bonus, then the combined total, the last 14 days and their programme count) and their class's two boards, **Most points** and **Most improved**, ranked by points, with nicknames only, their own row highlighted, and ties sharing a place. It comes from student-api `leaderboard`, which always uses the student's own class.
- **Teachers:** the **Leaderboards** page has this class's two boards (teacher-api `leaderboards`, ranked by points) and **All my classes** (teacher-api `leaderboards_all`: every class they own, with the class name, ranked by percentage). The Most points boards show the secured, level, programme and re-secure bonus totals, then the combined points (a server not yet updated shows "–" for the four). A student's page shows their secured, level, total and re-secure bonus points for each unit, their stars, their programme count and points, and the combined total. In local mode the same rule runs on this browser's records.
- The server sends only nicknames, class names (teacher views), points and percentages: no unit detail, attempts, codes or PINs. A student gets their own separate totals; other students' rows on their board have only the nickname, the combined points and the place.

### Certificates

A student earns a certificate for a block of units once every unit in the block has its **floor at 100%**. The rule is in `certificates.js`, which uses `secured.js` as it is. The server and the teacher view's local mode both use it.

- **Blocks:** the six on the Students page: Programming fundamentals, Advanced programming, Validation, Searching and sorting, A-level: Programming techniques, A-level: Data structures. The old Validation unit counts only for a student who has started it, because the others never see it.
- **Floor:** secured.js's floor. It is 50% when a unit is first secured, and goes up 10 each time the unit comes back to 100% after dropping, up to 100% (so after the fifth return). A unit never secured has no floor at 100%.
- **Earned date:** the day (in the UK) the last unit in the block reached a floor of 100%. For each unit, `certificates.js` asks secured.js's `score()` for the floor at each level 10 pass with no hints, and takes the first pass where it is 100%. Example: a unit secured on 7 September, then brought back to 100% on 15 and 23 September and 1, 9 and 17 October, has floors of 50, 60, 70, 80, 90 and 100%, so it reached 100% on 17 October. If the block's other units got there earlier, the certificate is dated 17 October.
- **One per student per block**, kept once earned with its first date.
- **Teachers:** the **Certificates** page lists every student with a certificate, in every class the teacher is on (own and shared), and each student's page has a **Certificates** panel. **Print** opens `certificate.html`: "Pythons and Ladders", the student, the class, the block, the date earned and "Issued by" the teacher. It has no buttons or menu and prints on one A4 landscape page. Its text travels in the address's `#` part, which is never sent to a server.
- **Backend mode:** teacher-api `certificates_for_class` and `certificate_for_student` work them out, save new ones in the `certificates` table (migration 0017; only the server writes it, and teachers read their own classes') and return only the student's name, the class name, the block name and the date. Students see no change.
- **Local mode:** the same rule (`teacher-data.js` `certificatesFor`), kept in this browser only (`Store.certificates`), never sent anywhere. The name for "Issued by" is typed on the Certificates page.

### Homework

A teacher sets a **number of tasks** for a class to do by a **due date**, from some **units** or any unit. A class can have several at once. The counting rule is in `homework.js`; the student's pages, student-api and teacher-api all use it (teacher-api and student-api through `supabase/functions/_shared/homework-server.js`). Backend mode only.

- **What counts:** a task passed for the **first time ever** (a repeat pass doesn't count, nor a task passed before the homework was set), of **any type** (write, predict, trace, Parsons...) in **any phase** (practice, placement, endless, assignment), in the homework's units (no units: any unit; a two-unit endless task counts if either unit is chosen), between when the homework was set and the **end of the due date** (the day in the UK). After the due date the homework still shows, but no new pass counts.
- **Flagged tasks don't count:** a pass of a task that had a large paste flagged (below) at or before it.
- **Skip on a homework task** (since 2026-11): in practice or endless, while an open homework covers the task's unit (`app.js` `homeworkFor`, the same check as the paste flag), Skip keeps the level and the fail streak as they were (`skipKeepingLevel`, the homework paste flag's path). The task is still recorded as a skip (the same record, with the same level before and after), never counts, and the student moves on to a new task with no extra message. Anywhere else Skip is unchanged; a placement question skipped during homework still ends as not passed.
- **Which tasks are homework tasks** (for Skip and the paste flag alike): only tasks in a unit the open homework covers (`Homework.coversUnits`). A homework with no units covers every unit; one with units covers only those, so a Skip or paste flag in any other unit follows the usual rules (it can lower the level). The task's units are the ones the rest of the app uses (`unitsOf`): a bank task's unit, or a template variant's own template's units (never its source task's). A combined endless task (two units) counts if either is covered, as its passes do. It depends on the unit only: a task the student passed before is still a homework task.
- **"x of y done"** stops at y; the homework is **Complete** when x reaches y.
- **Students:** a **Homework** card for each homework of their class on the home page, above the assignments: the due date, the units (or "Any unit") and "x of y done", or "✓ Complete". Past the due date the card also says "The due date has passed. New tasks no longer count." Nothing else changes.
- **Teachers:** the **Homework** page (side menu, hidden in local mode). It shows the class chosen at the top of the teacher view, own or shared, as every other page does (since 2026-11, review finding B2; it used to have its own class picker, which didn't follow the top one); set the number of tasks (1 to 200), the due date (today or later) and units (optional; open a block to tick its units, or Select all of the block). Each homework shows who set it and how many students have completed it, with **Report** and **Delete** (its creator or any other teacher on the class). The **report** has one row per student: Done (x of y), the units the counted tasks were done in, and every flagged task, labelled **Paste flagged** with the task's name. Every column sorts. The report is the only place a teacher sees homework paste flags; nothing is emailed.
- **Server:** teacher-api `list_homework`, `create_homework`, `delete_homework` and `homework_report`, and student-api's `homework` list (also in `get_progress`). Each works out the students' progress and saves it in `homework_progress` (migration 0018; only the server writes it). student-api works it out again after a pass or a paste flag arrives, and sends the new count back, so the home page is up to date. Only names, numbers, units and task ids are returned: no ids, PINs, codes or attempt text.

### Large paste flag

A paste into the code editor of a write or write-from-scratch task is flagged (`paste-flag.js` `reason`, everywhere on the site) when either is true:

- **It is the whole program, of 3 lines or more** (since 2026-11; `WHOLE_MIN_LINES`): just before the paste, the editor held nothing else. It was empty, or held only the task's starter comment ("# Write your program here"), or only blank lines. "Nothing else" means the text that stays when the paste goes in, so pasting over the whole selected program counts too. The student's own comment or code doesn't count as empty. The paste's lines are counted without blank lines at its start and end, so a one- or two-line paste into an empty editor isn't flagged (nor two lines with blank lines around them).
- **It is long**: a single paste of more than 8 lines, even into a program the student had already started.

It isn't compared with earlier attempts.

- **Expected output is never flagged.** A paste whose lines appear, in order and together, in one of the task's tests' expected output (the text the Expected output box and a failed test show, as `Checker.normalise` compares it; blank lines at the ends and spaces at each end of a line ignored) counts as expected output. That match is exact, so code can't pass as output by accident. A paste of only blank lines isn't flagged either.
- **Recorded** as an event (`record_type` `paste_flag`, an `f-` id, the unit and the task id; migration 0018), sent through student-api `add_events` in backend mode, and kept in this browser in local mode (`Store.pasteLog`). It isn't in the full export.
- **The task is skipped** (since 2026-11): a skip record (an attempt with kind `skip`, result `skipped`), timed just after the flag. It is never a pass, and it never counts for the secured score or for homework. The student's code isn't run against the tests: the paste is judged as it happens, and Check does nothing while the flag is being recorded, or while an assignment task is flagged. No code is stored with it.
  - **Practice and endless:** exactly a Skip button press, through the same code (`app.js` `skipTask`, then `moveOnFrom`). So it counts as a failed task: the fail streak goes up, and two fails or skips in a row (`FAILS_IN_A_ROW_TO_LEVEL_DOWN`) move the student down a level, as Skip does. The skip record carries the level before and after. The student gets a new task.
  - **Homework** (practice or endless with an open homework that covers the task's unit; see "Which tasks are homework tasks" under [Homework](#homework)): the same skip record and the same move on to a new task (`moveOnFrom`), but the **level is kept** (`skipKeepingLevel`, `PasteFlag.outcome` `keepLevel`): no level change, no fail streak, and the record shows the same level before and after. The task doesn't count (homework.js ignores a task flagged before its pass). Since 2026-11 the Skip button on a homework task does the same (see below).
  - **Placement:** the Skip button too: the question ends as not passed, so it can lower the starting level. The next question comes.
  - **Assignment** (a fixed list): a skip record (the Skip button records nothing in an assignment); the task is marked **Tried** and the student stays on it, with "Your teacher has been told this code was pasted in. Clear the pasted code and write it yourself." and a **Clear code** button. Check doesn't run the code while it is flagged; it shows the message again. **Clear code** empties this task's editor and its Undo, so the pasted code can't come back. The student deleting all the code themselves does the same. Nothing else changes: the Tried mark, the flag and skip records, the other tasks' answers and the student's progress stay. They can then write it and pass it as usual. A whole-program paste after that is flagged again. The flagged state is kept with the task's answer in this browser (assignment work), so it shows again when the task is opened again.
  - A task already passed: only the flag is recorded, with the message.
- **The message**: in homework, "Your teacher has been told. This task doesn't count towards your homework. Here is a new task." In an assignment, the message above with Clear code. Anywhere else, "Your teacher has been told this code was pasted in. Try writing it yourself." It shows above the new task (with the level message, if the level moved), or under the editor in an assignment.
- Teacher practice never flags anything (nothing is recorded there).
- **No migration or server change**: the server already accepts a skip record in every phase (including assignment), and a paste flag of any number of lines above 0.
- **Details kept with each flag** (from migration 0019, and in this browser's store from then): the phase the student was in (practice, placement, endless or assignment), the number of lines pasted, and the open homework's id (the soonest due, or none). The pasted text is never kept. Older flags have none of these.

#### On the teacher's Students page

- A **small red flag** next to the level, in the unit's **Level** cell only, when the student had a large paste flagged in that unit; several show one flag with the count ("3 flags"). Its label is "Paste flagged", the flag's one name on the teacher side (review finding N3; it was "Large paste flagged" here and "Possible AI use" in the homework report). The Freshness cell and the sort order don't change. Owners and co-teachers see the same.
- **Selecting it** (or Enter) opens a dialog (the shared `openDialog`) with each flag, newest first: the date and time (UK time), the task's name, where it happened (practice, placement, endless, assignment or homework, with the homework's due date), the lines pasted, and the student's **next check** on that task: the earliest Check or skip on the same task after the paste, with its result and time. Older flags show "Not recorded" for lines and homework, and their phase is worked out from the next check where there is one.
- **The code shown** is that next check's own saved code. The site keeps code only for a **failed** check (for 30 days on the server), so a passed check, a skip or cleared code says why there is no code. No new code is ever stored. "No check since the paste yet." when there is none. The code block wraps long lines, so the page never scrolls sideways.
- **Backend mode:** teacher-api `paste_flags_for_class` (any teacher on the class), with the rule in `paste-details.js` and `_shared/paste-flags-server.js`. It reads only the class's students' flags and, per flag, the one next check: never the attempt log, a PIN or a login code. **Local mode:** the same rule on this browser's own record (`Store.pasteLog`).

### "Fix soon" changes (2026-11, review report group 2, prompt 19)

The finding IDs are those in `review-report.md` and `fix-soon-plan.md`. Display and wording only: no rule, stored data or server file changed.

- **N1:** on My progress (and in the tour) a skill is **mastered**, not "secured"; units keep the band name **Secured**.
- **N3:** the paste flag has one name on the teacher side, **Paste flagged** (the Students page's flag, key and dialog, and the homework report's column, chip and notes).
- **N5:** the Classes page says the stage decides which units count in averages (and which sections open first), and that every unit still shows on the Students page.
- **N7:** tab titles, the logo's alt text, the page headers and the landing heading say **Pythons and Ladders**. The export file names (`python-practice-….csv`) are unchanged.
- **N12:** the Needs review help no longer names a person.
- **L1:** the side menu order is Students, Homework, Assignments, Misconceptions, Leaderboards, Certificates, Reports, Task browser, Classes, Settings.
- **L2:** the Homework page lists the class's homework first; **Set homework** opens the form below it (Cancel closes it); a report opens inside its own homework's card.
- **L4 and S1:** the Students page has one help paragraph above the tables, the colour key right under the tiles, and the longer rules in a closed **More about the colours**.
- **L5:** in backend mode the student's header has a **Change nickname** link that opens the same form; **Delete everything saved for me** sits apart from it, below a line.
- **L7:** the Misconceptions page opens on **All units**.
- **S2:** a class with no students shows "No students yet. They join with the class code …" (local mode: "No students yet. Students appear here once they use this browser.") instead of the tiles, help and tables.
- **T1:** unchanged at the time; changed in 2026-12 after pilot feedback: the tiles count units, not students.
- **T2:** the leaderboards show each total as "630 of 12,000": the points out of the most possible (300 a unit, every unit, the leaderboard rule). Display only. (Since prompt 24 the combined total is the number only, "12,400", as it has no limit.)
- **T3:** the teacher's student page shows a bar for any started unit outside the class's stage, tagged "(not in this class's stage)" and not in the average; Reset placement lists only started units ("No unit started yet" when there are none); the points table says "Points count every unit, as on the Leaderboards page."

### "Later" changes (2026-11, review report group 3, prompt 21)

The finding IDs are those in `review-report.md` and `later-plan.md`. Display and wording only: no rule, stored data, export file or server file changed.

- **N6:** the tour says "score", not "freshness score"; its step is called **Your score**. **N8:** the student home page's assignments heading is **Assignments**, and the tour's reminder says "a new assignment".
- **N9:** the Import help names the export by its button, "Full attempt log (CSV)". **N10:** the Student logins table says **Remove** ("Remove Ada and all their data for good?", "Yes, remove").
- **N11:** failure categories show by a plain name on screen (`teacher-data.js` `FAILURE_NAMES`, `failureName`): Recent attempts on the student's page ("fail (Wrong output)"), the Most-failed tasks table, and since prompt 22 the Misconceptions page's unmatched attempts and each assignment's "Most common failure" column. The exports keep the codes.
- **N13:** Endless mode's lock says "Pass 2 level 10 tasks in a row, with 1 hint or fewer each time and no "Show me how", to unlock Selection." (at level 10) or "Reach level 10 in Selection, then pass 2 tasks there in a row with 1 hint or fewer and no "Show me how". You're at Level 6." ("and no "Show me how"" since prompt 22.) The unlock rule is unchanged.
- **N14:** local mode's header link is "Not you? Switch student". **N15:** "Every export is free." is gone. **N17:** the Students table's second column is **Row**; the unmatched table says **Share unmatched** and **Has buggy programs**. The export columns (such as RAG) are unchanged.
- **L3:** the Classes page has the chosen class first, then Import a full export (its own closed section), Delete this class, Create class and What is kept.
- **L6 and T4:** Reports has Exports and **Level changes** (its own closed section); Compare classes is on the Leaderboards page, under All my classes.
- **L8:** under 700px the teacher menu is one closed button, **Menu: <page name>**. **L9:** the All my classes boards show Points, then %, as This class does; they are still ranked by %.
- **L10 (decision):** the Certificates page has the heading **All your classes** above the class lists (backend mode). **S4 (decision):** the class averages line is inside **More about the colours**.
- **S5:** Needs review starts closed. **S8:** a shared class's note is "Shared with you by Ms Owen."; the add-a-teacher button is **Add**. **S12:** the Reports line pointing to Misconceptions is gone.
- **S11:** Leaderboards, Certificates, Homework and Reports have a short help line and the rest, word for word, in a closed **How it works**.
- **S6:** Not matched yet says "No failed attempts yet." for a class with no failed attempts. **S10:** local mode's menu hides Classes, Assignments and Settings (as Homework).
- **B5:** the home page's unit cards count practice tasks only, as My progress does. **B10:** on a phone the tour card is at most a third of the screen tall, and its text scrolls inside it.
- **B7:** with a name in the Students page's filter, the Levels table popup says only matching students are in the file. **B8:** `certificate.html` opened on its own already shows "This certificate couldn't be shown. Open it again from the teacher view's Print button." (no change; a test now checks it).

### Class stage

A class's stage (`classes.stage`: `ks3`, `gcse` or `a-level`) decides which units the Students page shows and which sections of its students' unit menu open by default: KS3 opens Programming fundamentals and Advanced programming; GCSE adds Validation, and Searching and sorting; A-level opens every section. Students can still open any section. The stage reaches the student app through student-api `get_progress` (`student.class_stage`) and is kept with the student's other cached data (`Store.classStage`). The first time a stage is seen on a computer, or when the teacher changes it, the open and closed sections start again from the stage (`Collapse.resetForStage`); after that the student's own opening and closing is kept. Local mode has no class, so every section starts open, as before. A server without migration 0013 sends no stage, and everything works as before (the teacher view shows every class as GCSE).

## Re-checking past attempts with new buggy variants (`recheck.py`)

`recheck.py` re-runs the misconception matching over every failed attempt in a full-data export. Use it to test new buggy variants against past data without running the trial again. It needs only Python 3: no browser, no Pyodide.

```
python recheck.py python-practice-full-data-2026-10-28.csv tasks.json
python recheck.py export.csv tasks.json -o rechecked.csv --misconceptions misconceptions.json
```

- It uses each variant's stored `outputs` from the tasks file, the same outputs the app used, so an unchanged export gives exactly the matches the app recorded.
- A variant with **no stored outputs yet** (for example one you have just added to a copy of `tasks.json`) is run with `harness.py` on the failing test's inputs, with the same 5-second limit as the app. Run `node tools/build-variants.js` later to store its outputs for the app.
- The output CSV (default `<export>-rechecked.csv`) keeps every row of the export. For failed attempts, `misconception_matches` holds the new matches, `previous_misconception_matches` the ones the app recorded, and `matches_changed` is `yes` where they differ. A summary of before/after counts for each misconception is printed.
- `--misconceptions` warns about variant ids that aren't in `misconceptions.json`.
- **Attempts on template variants** (task ids like `d-maths-L9b#1234`) are matched against the variant made again from `templates.json` (next to the tasks file, or `--templates`) with `node tools/expand-template.js`, so they keep their matches. This part needs Node.js; without it those attempts keep the app's matches and are marked `matches_changed` = `skipped`.
- **Moved tasks are found by their old id.** An export from before the move names them by the old id, for example `loops-L5a` instead of `while-L5a`. `recheck.py` finds them through `former_ids`, so those attempts keep their matches. The teacher view also uses `former_ids` to show such tasks' titles.
- To try a new misconception: add a variant to a copy of `tasks.json`, run `recheck.py` with that copy, and check the changed rows. If it works, add the id to `misconceptions.json`, add the variant to the real task (and its id to the task's `tags`), then run `node tools/build-variants.js` and `node tests/validate.js`.

## Adding tasks to `tasks.json`

`tasks.json` is an array of task objects. Every task needs these fields:

| Field | Type | Notes |
|---|---|---|
| `id` | string | Unique. New units use `<unit prefix>-L<level><letter>`, e.g. `maths-L3a`, `while-L3a` or `for-L3a`. Selection keeps its original ids, e.g. `elif-L3a` |
| `unit` | string | `output`, `variables`, `maths`, `selection`, `loops-condition` or `loops-count` |
| `level` | integer 1–10 | Must match the ladder: levels 1–2 `predict`, 3–4 `fill`, 5–6 `parsons`, 7 `fill`, 8–10 `write` |
| `type` | `"fill"`, `"parsons"`, `"predict"` or `"write"` | |
| `title` | string | Short |
| `description` | string | What the student must do. Line breaks (`\n`) are shown |
| `starter` | string | Starting code (use `""` where not relevant) |
| `solution` | string | Reference solution. It must pass all of the task's tests |
| `tests` | array | `[{ "inputs": ["15", "yes"], "expected": "Adult" }]`. Inputs are strings, handed to `input()` in order |
| `hints` | array of 1–3 strings | Ordered from least to most revealing |
| `skills` | array of 1–3 strings | From the unit's skill list in `curriculum.js` |
| `tags` | array of strings | Contexts and misconceptions, e.g. `"= vs =="`, `"int() on input"`, `"money"`. Up to 3 misconception ids from `misconceptions.json` (all capitals, e.g. `"GT_VS_GTE"`); every other tag is lower case. `"placement"` makes it a placement task |
| `buggy_variants` | optional array | `[{ "misconception": "GT_VS_GTE", "code": "…" }]`. Each id must also be in `tags`. `outputs` is filled in by `node tools/build-variants.js` |
| `former_ids` | optional array | Old ids of a task that was moved to another unit, or of a duplicate merged into it, e.g. `["loops-L5a"]`. With `"former_ids_are_replacements": true` they are ids of different tasks this one replaced: the teacher view still finds them, but saved progress, imports and `recheck.py` don't treat them as this task. They must not be used by any current task. Keep them: `recheck.py`, the teacher view and the loading of saved progress use them, so older attempts and exports still find the task |
| `worked_example` | object (practice tasks) | For "Show me how". Filled in by `node tools/add-worked-examples.js`; edit the examples in `tools/worked-examples.js` |

Some types need extra fields:

- **`fill`**
  - `starter` contains `____` blanks: exactly 1 at level 3, exactly 2 at level 4.
  - At level 7, at least one blank must be a whole line, i.e. an answer containing a space.
  - `answers` lists the text for each blank, in order. The starter with the answers filled in must equal `solution` exactly.
- **`parsons`**
  - The lines of `solution` become the puzzle pieces. Indent with 4 spaces per level and leave no blank lines.
  - `distractors` holds wrong lines: exactly 1 at level 5 and exactly 2 at level 6. A distractor must not be identical to a solution line.
- **`predict`**
  - `solution` is the program shown to the student.
  - `options` holds 3–4 possible outputs, all different. Use `\n` for multi-line output and `""` for "nothing printed".
  - `answer` is the index of the correct option.
  - `tests` holds exactly one test, whose `expected` equals the correct option. Its inputs are shown to the student.
- **`write`**
  - At level 8, `starter` gives part of the program.
  - At levels 9–10, it is just a comment.

How outputs are compared:

- Only what the program `print()`s is compared. Prompts passed to `input("...")` are **not** part of the output.
- Trailing spaces on each line, and trailing blank lines, are ignored.
- Everything else, including capital letters, must match exactly.

To add a new unit:

1. Add it to `UNITS` in `curriculum.js`, with its skill list.
2. Add at least 30 tasks, with at least 3 for each of its 10 levels and every task type used, and 2 placement tasks at each of levels 2, 5, 7 and 9.
3. Add a worked example for each of its skills to `tools/worked-examples.js`, 3 from-scratch templates, and 3 combined templates with the unit before it.
4. **Backend mode:** add the unit id to `UNITS` in `supabase/functions/_shared/rows.ts` and to the unit checks in a new migration (as `0006_data_types_unit.sql` and `0007_strings_random_lists_units.sql` do). Deploy both before publishing the website, or the server refuses the new unit's work for good.
5. Add the unit id to the unit list checked in `tests/validate.js`.

Placement tasks are ordinary tasks with the `placement` tag, at level 2, 5, 7 or 9. Their ids use `P` instead of `L`, e.g. `sel-P7a` or `while-P2a`. Keep at least 2 per placement level in each unit.

**After editing, always run `node tools/build-variants.js` (if you touched buggy variants or tests), `node tools/add-worked-examples.js` (for a new practice task), `node tools/derive-templates.js` (to remake the templates made from the bank), then the test script.**

## Saved data and earlier versions

No `localStorage` key was renamed and no stored record changed shape. When a student's progress loads, `migrateProgress` in `app.js` brings it up to date and only adds to it:

- skills saved under their old names (`and-or`, `validation`) are merged into the new names
- the log and any task in progress for the removed duplicate `sel-L10d` are merged into `logic-L10b`
- `passedFingerprints` is filled in from the tasks already passed, and `failedAttempts` is counted from the student's attempt log
- `version` is set to 2. Running it again changes nothing.

`tests/fixtures/saved-data-v1.json` is a saved class (progress, attempts, level changes, button uses, placement results) in the format from before these changes, and `saved-data-v1-export.json` is the export that version gave. The feature tests load it, bring it up to date, and check that it still loads and exports every row it exported before, with the same values.

## Testing

```
node tests/validate.js
node tests/exam-mode.js
```

`node tests/exam-mode.js` is Exam Mode's gate (a few seconds; see [Exam Mode](#exam-mode)).

This needs Node 18+ and Python 3 on the PATH (set `PYTHON=...` to use a different interpreter). It makes about 7,100 template variants and runs about 41,000 Python programs, which takes 10 to 15 minutes. `node tests/validate.js --full` tries more seeds per template and runs the repeat rule for longer. As in the app, each program is stopped after 5 seconds (`tools/run-python.js`), so a buggy variant that loops forever without printing anything can't hang the tests. It checks:

- **Units:** every unit has at least 30 tasks, at least 1 per level (counting only tasks that can be set at that level: units have different numbers at each level) and every task type its ladder uses at least once. Selection keeps at least 70 tasks.
- **Explainer:** every task in the A-level units, and every variant of their templates, has a one-sentence explainer with its placeholders filled in, and a predict task's never contains the answer; a derived template has one exactly when its source task does.
- **Task fields:** every task has the required fields, a valid unit, a valid level and type, and 1–3 skills from its unit's list. A task with no skill tag fails.
- **Templates:**
  - each template makes at least 5 different variants (from 20 seeds, or 16 for a derived template), and the same seed always gives the same variant; every variant has a fingerprint
  - every practice task has a derived template, and placement tasks have none; a derived template keeps its source task's unit, level, type, skills, misconception tags, buggy variants, number of blanks, distractors and options
  - every template's `source` is a practice task with a worked example
  - every pair of units taught one after the other has at least 3 combined templates
  - every variant passes all the task checks below, including running its reference solution against its tests
  - every unit has a template at every level and a from-scratch template, and there are at least 10 combined templates
  - each combined template uses a skill from each of its units
- **Contrast:** every text and background pair meets WCAG AA in the Light, Dark and High contrast themes, and `styles.css` has no hard-coded colours outside the theme blocks.
- **Level rules:** each level uses its ladder's task type, and the blank and distractor counts match the level.
- **Reference solutions:** each one passes its own tests and uses all of its inputs. They are run through `harness.py`, the same runner the browser uses.
- **Parsons tasks:** solutions still pass when rebuilt from loose lines plus indent levels.
- **Starters:** the starter code of write and fill tasks doesn't already pass.
- **Predict tasks:** no wrong option matches the real output.
- **Harness and error messages:** the input stub, too much output and too much input all behave correctly, and errors get friendly explanations with no traceback text.
- **Adaptive rules:** normal and fast moves up, the skill-variety condition, moves down for fails and hints, `failsInARow`, the limits of 1 and 10, the messages, and task choice (right unit and level, no repeats, `skillMinLevel`, varying the skill).
- **Progress and Endless mode:**
  - the Secured rule, and rebuilding skills from old history
  - completing Level 10, and the from-scratch schedule
  - Endless-mode choice: it never uses a unit that isn't completed, sets combined tasks only with 2+ units, makes variants once bank tasks run out, never gives the same task twice in a row, and never gives a passed fingerprint
- **Never repeating a passed task:** in practice (three units and levels) a passed task is never served again and the pool never runs out over many passes in a row; a failed bank task and a failed template variant can come back (but not straight after themselves).
- **Section 5 fixes:** `sel-L10d` is gone and `logic-L10b` keeps its id; no task uses an old skill name; `var-L10j` says "For 1 person"; `while-L6c`'s description is accurate. It also prints a report of the Maths tasks containing `if`, `elif` or `else`.
- **Worked examples:** every practice task has one, it isn't the task's own solution, it shares no text with the task, and it's up to date.
- **Placement tasks and misconceptions:**
  - at least 2 placement tasks per placement level per unit
  - every misconception id is in `misconceptions.json`, with at most 3 per task, and each variant's id is in its task's tags
  - stored variant outputs are up to date, every variant fails at least one test, and predict variants give one of the wrong options
  - every id has variants on at least 3 bank tasks, and on at least 3 within the loops units for every id those units use
  - `former_ids` are unique and not used by a current task
- **Units and skills:** the units are listed in the order above, and a skill in two units' lists (`accumulator`) counts for the task's own unit.
- **Each level's task type** comes from the ladder, or from the unit's own `levelTypes` (File handling, the levels with two types in the searching and sorting and A-level units); a unit with `noScratch` has no from-scratch templates and needs none, and a unit with `noPlacement` has no placement tasks.
- **Trace and pick-the-missing-line tasks:** a trace task's stored table is the one tracing its solution gives, and fits the rules (at most 40 rows, cells to fill in); its buggy variants' stored rows are up to date and differ from the real table; a pick-the-missing-line task has one gap, 3 or 4 different options, and every wrong option fails a test.
- **Glow:** every theme has `--glow` and `--glow-outer`, and the glow doesn't pulse with reduced motion.
- **Feature tests** (`tests/features.js`, also runnable on their own with `node tests/features.js`):
  - **Placement:** passes 2 and 5, fails 7 → starts at 5; passes 9 → 8; fails everything → 1. It can't be repeated, and a teacher reset allows it once more with different tasks.
  - **Buttons:** each can be used once per unit, moves by `BUTTON_JUMP_LEVELS`, resets the streaks and logs the change.
  - **Classifier:** one fixture per failure category, each with a friendly message ending in one "What to try" line.
  - **Explanations:** every misconception id in `tasks.json` has an explanation of 2 or 3 sentences that contains no line of any solution.
  - **Saved data:** the saved class in `tests/fixtures` loads, is brought up to date (skills renamed, `sel-L10d` merged, counts filled in), and exports the same rows as before.
  - **"Show me how":** offered after the 2nd failure and every later one; a pass after it isn't strong; it isn't counted in the 3-hints move down; it's logged as a `show-me-how` hint and explained in the data dictionary.
  - **Matching:** an answer matching a buggy variant is tagged; one matching none is not.
  - **Data:** every misconception id used in tasks exists. The full export contains every attempt, level change, button use and placement result, and the data dictionary covers every column.
  - **Functions, File handling and 2D arrays:** each unit's tasks per level, placement tasks, ids, skills and level types; hints that name a skill use the skill list's word; no SQL, recursion, classes, list comprehensions or imports; no `return` in Functions (no return value); File handling has only puzzle tasks and templates, writes its own file before reading it, and has no from-scratch templates; each run starts in an empty folder; the ten new misconceptions; the new error advice.
  - **Strings, Random and Lists:** the unit order; each unit's tasks per level, placement tasks, ids and skills; only the Python each unit teaches; no validation or authentication tasks; hints that name a skill use the skill list's word; the six new misconceptions; Random predict answers don't depend on the numbers; `harness.py` and `pyRandom` give the same numbers; the new error advice.
  - **Printing rule:** no task joins values with `+` and `str()` inside `print()`; every task that builds and stores text with `+` says why in a hint; every task that casts `input()` says "casting"; the two new predict tasks exist.
  - **Expected output:** every non-predict task's box shows the example test's output exactly as the checker compares it (or the "No output" line), never a hidden test's input or output, and says how many tests are hidden. A failed hidden test's message says nothing about it; the results list under the message shows each failed test's input, expected output and the student's output, and nothing about a passed test.
  - **Task browser:** search by id, title, old id and variant id; every test's expected output is the checker's and every model solution passes against it; it shows the same box as the student's page; the model solution starts hidden; no student page loads the browser.
  - **No teacher link:** no student page (`app.html`, `practice.html`, `progress.html`, `endless.html`), and no script one loads, links to `teacher.html`.
  - **Home page and unit groups:** the home page's four buttons and their targets, its logo, tagline and Dark default (not used by the other pages); `#join` and `#signin` open the right form; the header wordmark and the tab icon on every page; back links go to `app.html`; the five groups hold every unit once, in order, with Validation, Authentication and Trace tables in the Validation group, the five searching and sorting units in theirs, and the seven A-level programming techniques units and the five data structures units in the A-level group's two subsections; the collapse buttons, remembered with storage errors caught; the teacher view's eight collapsible sections, with their own key, run through collapse.js (start expanded, collapse, stay collapsed after a reload, still work with storage blocked); no "Haven't started a unit" box.
  - **Students page tables (2026-11):** one table per block with every unit of the block and every student; the sticky Name and Shows columns; each table scrolls inside its own wrapper, not the page; each block's button opens and closes it (Hide/Show, aria-expanded), is remembered after a reload, and stays closed after a sort; the name links to the student's page; the paste flag stays in its unit's Level cell. `tests/backend-client.js` checks that each class's students and units all reach the tables from the server's rows.
  - **Trace tables and searching and sorting:** Trace tables' 3 trace tasks per level (1–2 short programs, 3–4 blanks, 5–6 input, 7–8 selection with the Line column asked, 9 a loop, 10 about 15 rows) and its placement tasks; each searching and sorting unit's 41 tasks and task types per level, no placement, lists of at least 5 items from level 7, a "Show me how" for every task type; no recursion, and Merge sort's note; derived, from-scratch and combined templates; the eleven new misconceptions; marking a trace table (an unchanged value written again, quotes), its failure category and evidence row, and matching a misconception on a row; the builder's checks for both new types, each with tasks it must refuse; `harness.trace_code`; migration 0010, `rows.ts` and the data dictionary.
  - **Validation and Authentication:** the ladder (predict, fill, Parsons, write); 5 tasks per level in Validation (one per kind of check, 10 of each) and 3 in Authentication (the same step at each level); 2 placement tasks at levels 2, 5, 7 and 9, with no buggy variants; 1–2 tests per task, with two different results where there are two; nothing out of scope (`try`/`except`, `.isalpha()`, `.startswith()`, regular expressions, hashing, files, dictionaries); a function returning `True` or `False` at level 10; the seven new misconceptions (3-sentence explanations, 3 or more tasks each) and the reused `EQUALS_VS_DOUBLE_EQUALS`, `BOUNDARY_LT_VS_LTE` and `GT_VS_GTE` (no duplicate ids); "Show me how" for every skill, with the re-ask loop at level 8 and the validation function at level 10; `val-L1t` has no cast; derived and from-scratch templates.
  - **A-level programming techniques:** the unit order and the A-level group with its Programming techniques subsection (drawn by `home.js`); the ladder, placement tasks `<prefix>-P2a/b` … `P9a/b` with no buggy variants, and Debugging's `noScratch`; each unit's coverage map (every angle has tasks that exist) and practice tasks at every level; an explainer on every task, inherited by every derived template; a "Show me how" for every task type; 3 combined templates per new pair and a from-scratch template for each unit but Debugging; the twelve new misconceptions (3-sentence explanations, variants on 3+ tasks), `RETURN_MISSING_NONE` reused, and `RecursionError` variants; object attributes in a trace table; migration 0011, `rows.ts` and the data dictionary.
  - **Explainer:** hidden before any check and after one wrong check, shown straight after the second wrong check or a pass, never on a task without one (`App.explainerShown`); the box starts hidden above the buttons, before Skip; a variant gets it with its own values; no database column, server check or attempt field names it.
  - **Assignments:** the assignment id goes into the attempt record, the row and the export (as the last column, with every earlier column unchanged) and the data dictionary; the per-task summary (tried, passed, struggled most); importing never rebuilds levels or passes from assignment work; assignment work is kept apart from the saved progress.
  - **`recheck.py`:** an unchanged export gives the same matches as the app (including an attempt on a template variant, made again from its template and seed); a new buggy variant changes the matches only for the attempts it applies to; an export that names a moved task by its old id keeps its matches.
- **Simulation:** `tests/simulate.js` runs nine made-up students through the rules. It checks the fast move up, the normal move down and the recovery drop with its ceiling, and that a student who uses "Show me how" twice doesn't change level because of it (compared with the same student without it). Run it on its own to see each student's level task by task:

  ```
  node tests/simulate.js
  ```

**Backend mode tests:**

- `node tests/backend-client.js`: `backend.js` against a fake server in memory (outbox, offline, signed out, shared computers, deleting). No network needed.
- The feature tests also check export parity: the same class exported in backend mode gives the same CSV, overview, quick look and detail log, and an imported export gives the same rows again.
- `node tests/sql/run.js`: row-level security and the server functions, in the local database (`npx supabase start`). Each file runs in a transaction that is rolled back. `assignments.sql` checks the assignments table: only the class's teacher can read or change its assignments, the table's checks, and that an attempt can only name an assignment of the student's own class. `data-types-unit.sql`, `strings-random-lists-units.sql`, `functions-file-arrays-units.sql`, `validation-authentication-units.sql`, `searching-sorting-trace-units.sql`, `a-level-programming-techniques-units.sql` and `a-level-data-structures-units.sql` check that every table accepts the units added by 0006, 0007, 0008, 0009, 0010, 0011 and 0012 and still refuses unknown ones; `searching-sorting-trace-units.sql` also checks that attempts accept the task types `trace` and `partial-parsons` and refuse unknown types.
- `$env:TEST_BACKEND = "1"; node tests/backend/run.js`: the Edge Functions and the API on the local stack (also `npx supabase functions serve`). Set `FUNCTIONS_ENV_FILE` to the secrets file to test an expired token too. With `$env:TEST_BACKEND_TARGET = "test-project"` it runs against the test project named in `tests/backend/config.local.json` (git-ignored), and refuses any other project. It makes its own teachers and deletes them afterwards.

**In-browser check (optional):** serve the folder and open `http://localhost:8000/tests/browser-check.html`. It runs every bank solution, and one variant of every template (derived ones made in Pyodide, as the app makes them), through the real Pyodide worker. It also checks that an infinite loop is stopped by the timeout and by the line limit. Making the variants takes a few minutes.

## Exam Mode

Exam Mode (`exam.html`) bridges the practice units and OCR J277 Paper 2 programming questions. Exam questions are written in OCR Exam Reference Language (ERL) and split into bullet points; each bullet earns about one mark point, and marks are given for parts of an answer, not just a working program. Students answer in **Python**, and everything is marked **in the browser** (no AI marking). The decisions behind it are in `docs/exammode/exam-mode-decisions.md`.

**Student experience after first use (Dec 2026, front end only), and the exam level rule (Dec 2026).** Student-facing words: *pack* is **exam set**, *rung* is **exam level** ("Exam level 2 passed", "Exam level 2 of 5"), *variant* is **version**, *block* is **building block**, *go* is **attempt**, and *mark point* is **mark** (teacher pages and these notes keep "mark point"). Code, data and routes keep rung, pack, block and variant (`#pack/B1/spot`, `rungStatus`, `exam-mode.json`); the gate (`tests/exam-mode.js`, "wording") fails if a student-facing string in `exam.js` or `exam.html` says pack, rung, block, variant, go, Parsons or mark point, or says "level" without "Exam level" or "Pythons and Ladders level". **The rule for exam levels 1-4 (every exam set): a level is passed the first time any attempt scores 100%; otherwise after 3 attempts (any score) the student moves on.** Whichever comes first fixes the outcome: **Passed** or **Moved on** (a 100% after moving on is practice and doesn't change it). An attempt is one completion (`completionsOf`: every part's first check; a paste-flagged attempt counts for nothing; a "Say it simply" attempt counts half towards the 3, and its marks count as before, so 100% with it passes). Both outcomes are worked out from the saved attempts (`levelStatus` in `exam.js`, which `rungStatus(pack, n)` returns for n = 1 to 4: `outcome`, `passed`, `movedOn`, `finished`, `passedAt`, `movedOnAt`, `attemptsLeft`); nothing new is stored and no table changed. **Exam level 5 keeps its own rule**: 80% or more first time across 3 attempts (`PASS_PCT`, which Secured also uses). It is never "moved on" from, so an exam set is **completed** only when exam level 5 is passed (`packStatus(...).completed`, `completedAt` = the time of the latest completion that finished a passing window, from the attempts' `at` times). After each attempt on exam levels 1-4 the **finish panel** (`finishPanel`, its text in `levelFinish`) says one of: "Score X of Y. You have N attempts left. Get 100% to move on now, or you'll move on after your third attempt." (Try again, Back to exam sets); "Exam level N passed: 100% on this attempt." (Next exam level, Try another version, Back to exam sets); "You've used your 3 attempts. Moving on to exam level N+1." (Next exam level, Back to exam sets); and, for an extra attempt after either, the score and "You already passed (or moved on from) exam level N" with the same buttons. The old "Next: …" button is gone from the single-step exam level pages, so a student can only move on after a pass or the third attempt; the buttons that go from one part to the next inside an exam level stay ("Next: see your score" after the last part). A summary says "done" only once the level is passed or moved on from. **Continue** goes to the first exam level neither passed nor moved on from (`packStatus(...).firstOpen`; `firstUnpassed` and `reached` still mean passed only). A completed exam set's card gets the teal `--em-done` colour (used by no Level, Freshness or grade tile), a **Completed** badge, "Completed 7 Dec", and its button reads **Try again** and opens the exam level picker (the exam set page, which lists each exam level as Passed, Moved on, In progress or Not started). The landing page groups exam sets into collapsible sections (Core, Common and Curveball, which are the blocks' tiers 1, 2 and 3 in the data, then Combinations) headed "3 of 5 complete"; the section with "Next up" is open, and what a student opens or closes is remembered in localStorage (`pyPractice.exam.sections.<student id>`, in try/catch). The "£" shown as "Â£" and "…" shown as "â€¦" came from double-encoded text in packs B1, B2, B4, B6 and B8; fixed in the pack files, and the gate checks no pack text has the mis-encoded characters. **Dependencies:** pack completion, Secured (`packSecured`, 80% on full questions), the Students-page Exam Mode tiles (latest full-question score) and the main-site Level and Freshness tiles don't use the exam level 1-4 rule. What does: Continue, the start-high nudge, the exam set page's statuses, and the teacher's "highest exam level passed" (`reached`) and exam level pass rates (`classOverview` `rung_passed`, which count 100% passes only; only `teacher-api` needs redeploying to use the new rule server-side; `student-api` imports `exam.js` but never calls the level rule).

**Order of the exam sets (Dec 2026).** Within each tier the exam sets run in the order of the main site's unit menu (fundamentals, then advanced, then validation, then searching and sorting), by the first unit that teaches the block (the first unit in the block's pnl; a tie goes to the block whose later units come earlier). A combination sits at the position of the latest of those first units among its blocks (ties: the next-latest, then the id). The order is stored as `teachingOrder` and `packOrder` in `exam-packs/base.json` (then `node tools/build-exam-mode.js`); the gate recomputes it from curriculum.js and the blocks' pnl and fails if the data drifts. Reordering changed no tier, weight or internal id. Since decision 42 (the 2026 paper had casting and files), B14 and B15 are Common, not Curveball; the mixed-set weights are unchanged.

**Where the data lives: `exam-mode.json`** (next to `tasks.json`). Since EM4 (decision 32) it is **built, not edited by hand**: each pack is its own file, `exam-packs/<id>.json`, and `exam-packs/base.json` holds the rest (the note, the spec, the teaching order, the blocks) and `packOrder`. `node tools/build-exam-mode.js` merges them into `exam-mode.json`, the one file the site loads and the edge functions import; `--check` (run by the gate) fails if the two have drifted. Edit a pack file, then rebuild.
- `blocks`: the 17 building blocks (input and store, selection, two conditions, loops, running totals, functions, …), each with its cue phrases, known mistakes and the Pythons and Ladders units and levels it builds on (`pnl`); `teachingOrder` is the order students see them in. **What students see is each block's `display` object** (EM1c, decision 23, wording approved by Theo in `docs/exammode/exam-mode-block-display.json`): a plain title saying what the code does, `questionExamples`, `python`, `erl`, `examTerm` and `commonMistake`. The Blocks page shows every block "plain job first" (the title; "In the question you'll see:"; "What to write:" with the ERL under it behind Show ERL; "Exam term:"; "Common mistake:"), rung 1's feedback names a block by its title and the bullet of the current question it answers (decision 24, so it never quotes another setting), and the tutorial shows B8 in the Blocks page's layout. The old `name` and `cue` are kept for planning and are never shown; no student-facing title starts with "…" (the gate checks it). Pack C1's planning title has a `display.title` for the same reason.
- `packs`: `C1`, the core combination (input + loop + selection + update + output), and `B3`, the block pack "Check two things at once" (the EM4 pilot). Each pack has a `kind` (`combination` or `block`: which five rungs it has) and a `status` (`live`, or `draft`: students don't see it; teachers try it in the Preview). **Every question carries its `rung` (1–5), its `variant` (A, B or C for rungs 1–4) and, for rungs 1–4, its `activity`** (the rung's content: bullet-to-code and examiner pairs, the skeleton's lines, the gaps, the steps, the Read the ERL items, the Fix errors). Rungs 1–4 hold three variants each, each in its own context (decision 21, so a rung can't be copied from the one before); rung 5 is a pool of 3–4 full questions. C1's variant A is its original questions (`C1-R1` playlist, `C1-Q0` gaming café, `C1-R3` tuck shop, `C1-R4` football club), so earlier records stay valid; variants B and C (car park, charity collection, sponsored swim, bake sale, paper round, recycling drive, running club, school library) and the full question `C1-Q3` (Concert tickets) came in EM4. Decision 42 added `C1-Q4` (Mini golf round), `C3-Q4` (Club sign-ups) and `B15-Q4` (Cinema takings). Each question has its stem, bullets, "say it simply" text, model answers (Python and ERL), tests, mark points with one feedback line each, and **test answers with the examiner's mark for each mark point**. Theo approved C1-Q0, C1-Q1 and C1-Q2 and the EM1b rung questions; everything added in EM4 waits for his reading of the review docs. A block pack also lists its block's named mistakes (`mistakes`, from the content plan), and its rung items, gaps, errors and test answers say which one they use (`mistake`).

**The landing page and tutorial (EM1b).** `exam.html` opens on a landing page that mirrors the main site: a card per pack with the rung reached, the first-attempt and best score on its full questions, and Continue (the first rung not tried yet, then the first full question not tried yet; EM5: the rung passed, the first rung not passed, and Revisit, below). The first visit shows a four-screen tutorial first (blocks and cue phrases, bullets becoming mark points, riders, how a pack works); it is remembered as seen, and "How Exam Mode works" on the landing page shows it again. The main page (`app.html`) has an Exam Mode button in its menu (EM1's banner tile was removed in EM1b).

**The five rungs.** 1 Decode, in two parts: *bullet to code* (for each bullet, pick the line that earns its mark from 3–4; the wrong ones are real mistakes from the examiners' reports and mark schemes, and the block is named after answering) and *mark it like an examiner* (two short answers side by side for a mark point: pick the one that earns it, and why; the answers are the rung question's own test answers, so the gate checks the marker agrees). 2 Skeleton (Parsons, checked as on the practice page), 3 Fill the gaps (each gap checked against `accept` / `acceptPattern`, then the program runs on `t1` and `t2`), 4 One bullet at a time (one editor, Run allowed, each step checked by its rule straight away), 5 Full questions (shown as an exam paper sets them, editor only, no Run; on Submit, the total, every mark point with ✓, ✗ or "check yourself", the feedback line when missed, and any notes; then Retry, See the model answer and mark scheme, or Move on). Rungs 1–3 have "Say it simply" (each use recorded) and show code in ERL, with "Show in Python" to switch.

**A block pack's five rungs (EM4, decision 32).** `exam.js` draws the rungs of a pack's kind (`ExamMode.RUNG_SETS`, `rungsOf(pack)`; the addresses are `#pack/<id>/<key>`): 1 **Spot it** (the Decode page: 3 bullets and 2 examiner pairs; an option can be several lines, with its own `erl`), 2 **Read the ERL** (the code in ERL only, numbered, no "Show in Python" or "Say it simply"; two multiple-choice items, each wrong option with its reason, and one typed "predict the output", compared after trimming, ignoring case and runs of spaces), 3 **Complete** (the Fill the gaps page; each gap accepts its Python and ERL forms, `accept` and `acceptErl`, ignoring spaces and keywords' case but not text in quotes; a mark per gap; a named wrong answer gets its own line, `wrong`), 4 **Fix** (the code numbered as shown, ERL by default, so ERL's endif lines count; for each error, pick the line and type the corrected line in Python: a mark for the line, and a mark for a correction that makes the tests pass when it is put in, at the line's indent, with every other error put right; a right correction against the wrong line number still gets its correction mark; variant C has two errors, four marks), 5 **Write** (full questions, as a combination pack's rung 5). Every rung has decision 27's Try again, Show answer and Next. Read the ERL, Complete and Fix are one record each (no step), so the server and homework need nothing new: one homework task per rung.

**Variants and the pool (EM4, decision 32).** A rung opens the variant the student has done least (A, then B, then C, then A again; `ExamMode.pickVariant`); a variant can also be opened by its address (`#pack/C1/decode/B`). "Done" counts this browser's times through (`visits` in the Exam Mode record, one each time the rung is opened and checked) and, at least, 1 for a recorded try (another computer's, or one from before EM4). Rung 5 lists the pool's questions done least (`poolShown`), the others below them, and Move on goes to the next of them. Records keep the variant's question id, so first attempts, best scores and homework work per variant. "Rung reached" was the highest rung tried, on any variant (decision 26), until EM5's pass rule below.

**Progress, revisiting, mixed sets and warnings (EM5; decisions 1, 10, 11, 14, 19 and 21).** All in `exam.js`, shared by the student page, the teacher view and the server:
- **Passing a rung** (`rungStatus`): the first-attempt marks of the rung's last 3 completions reach 80%. A completion is one time through a rung 1–4 variant (every part) or one full question: a visit's first checks (each record carries its visit, `rec.visit`; Retry on a full question keeps the visit). "Say it simply" makes a completion count as half; a paste-flagged one doesn't count; a mixed set isn't a rung; once passed, a rung stays passed. Records from before EM5 (no visit) count their first attempt as one completion. "Rung reached" is now the highest rung passed ("Rung 3 passed"), and a pack is passed when rung 5 is (`packStatus`); the pack page shows "2 of 3 done, 85% so far".
- **Nudges** (`startHighNudge`, `lowNudge`, never a block): opening a rung above the first one not passed; a first time through under 50% suggests the rung below and the pack's Pythons and Ladders level. Shown in `#em-nudges` above the page.
- **"Not done yet"** (`pnlWarnings`): the pack page warns for each `pnl` unit whose first level the student hasn't reached in the main site (their own progress, `Store.loadProgress`), linking the unit. Each `pnl` lists the levels where students write the construct: the unit's write levels in `tasks.json` with a task using it, so the warning names the first of them (usually level 8; Range checks 7, Linear search 9, Variables and input 10 for joining text into a message; File handling has no write tasks, so its whole-lines level 8). The gate checks every block's and pack's map against `tasks.json`.
- **Secured score** (`packSecured`, `secured.js`'s rule through `Secured.fromPassTimes`): a top pass is a full question of the pack (in the pack or a mixed set) at 80% or more first time, with no "Say it simply" and no paste flag; two secure it at 100%, it fades 10 points a week to its floor, one more brings it back. Under 100% the card says Revisit and goes to rung 5's question done least.
- **The landing page** (`landingSections`): Blocks (the block packs in teaching order), then Combinations (C1–C8), with "Next up" on the first pack not passed.
- **Mixed sets** (`#mixed`, `pickMixed`): the student ticks blocks ("All Core", "All") and a size (3, 5 or 8). Questions come from the rung 5 pools of those blocks' live packs and the combination packs they cover; at least one core combination (C1, added and said so when the blocks don't cover it); Core more often than Common, Common more than Curveball; the least done first. No Run or timer; blocks named only after marking; Retry, the model answer and Move on; the end shows the score and the blocks each question used. Each answer is recorded with `set: "mixed"`: it counts for the leaderboard, homework and the pack's secured score, not rung progress.
- **The server** (migration `0022_exam_mixed.sql`, adds only): `exam_attempts.visit_id` and `set_kind` ('mixed', full questions only). Before the migration, `exam-server.js` saves and reads rows without them (`newColumns`).
- **The teacher view:** the Exam Mode grid is grouped like the landing page, scrolls sideways, and shows Passed or "Rung 3 passed", the secured band and a Mixed sets average per student; Reports and the export (`pack_passed`, `secured_pct`, `secured_band`, a `mixed_set` row per student) follow.

**Practise my weak spots.** A button on the landing page (`#weak`) builds a mixed set of 5 from the student's lowest-scoring building blocks (`weakRanking`, `pickWeak`). A block's score uses the leaderboard's rule (`countedFirsts`: the first attempt at each question, auto-marked marks only, paste-flagged answers left out, "Say it simply" at half) over the full questions (exam level 5) of that block's own exam set; combination questions aren't shared out between their blocks. A block qualifies with 2 such questions; with fewer than 3 qualifying blocks no set is made and the student is offered an ordinary mixed set. Lowest first; a tie goes to the block done longest ago. The set is one core-combination question and four from the three weakest blocks (two from the weakest), least done first, shuffled. It is a mixed set in every other way (leaderboard, homework, secured score; not exam level progress), and no block is named until a question is marked. No server change.

**Something wrong with this question?** (backend mode only; not in local mode or Preview.) A link under every question page and result opens a short form: a type, and a note of up to 300 characters. It sends the question id, exam level, step, version and the attempt's id, never the student's code, and changes no mark. 5 a student a UK day. The teacher's Exam Mode page lists the chosen class's reports under **Reported problems**, newest first, with a Done tick. Server: `exam_reports` (migration 0023), student-api `report_problem`, teacher-api `exam_reports` and `exam_report_done`, all in `exam-server.js`. Before 0023 is applied the student is told it isn't ready, and the teacher's list says it needs the newest server.

**Paper practice** (`#paper`; shown when Exam Mode is, not in Preview). The student picks 1, 3 or 5 full questions with the Mixed sets picker (a set of 3 or 5 has a core combination; a set of 1 comes from the chosen blocks), least done first and unseen answers first. The question page shows the question as the exam does, with **Print this question** (a print stylesheet: the question and ruled lines) and no editor or Run; nothing from the solution is in the page until **I've finished writing**. Then: the model answer (ERL behind Show ERL), the slips to check for (the question's named mistakes, `slipsFor`), the guidance (`studentGuidance`: the question's `guidance` with references and marker notes removed) and a Got it / Not got it for every mark, with no default. Recorded as an Exam Mode attempt with every mark `status: "self"`, no code, and the note `paper-practice` in `exam_attempts.notes` (no new column); in the browser's records it is `set: "paper"`. It counts towards **homework** (a task `exam:<question>|5`, the same task as a typed answer to it, so a later answer counts again only if it scores higher) and as "done" when questions are picked, and towards nothing else: not exam levels, My exam scores, secured scores, grade-band tiles, the leaderboard, the weak-spots ranking or the teacher's most-missed marks. The teacher sees a "Paper questions (self-marked)" count per student and a separate **Paper practice (self-marked)** list in the student's detail. **Seeing the model answer here is the same as See the model answer** (decision 9): later typed tries at that question are practice only. Its `exam_model_seen` event carries the same time as the attempt, so the server accepts the attempt.

**Draft packs and the teacher's Preview (EM4).** Students only see live packs, by any address; draft packs are left out of assignments, homework parts, the teacher's overview, Reports and the export (`ExamMode.livePacks`). The teacher's Exam Mode page has a **Preview** list of every pack, draft packs first and then the live ones, each labelled Draft or Live; Preview opens `exam.html?preview=<pack>` in a frame (only inside `teacher.html`, as the Task browser's teacher practice), where the pack works exactly as for a student, with every variant linked from its pack page, and **nothing is saved**: no browser storage, no server, no events (`app.js stopRecording`, and no backend); the records live in memory while the frame is open, so the rotation and summaries still work.

**Review docs (EM4).** `node tools/exam-review.js [ids]` writes `docs/exammode/review/<id>.md` for each block pack (B3; content batch 1: B1, B2, B4, B6, B8; content batch 2: B5, B11, B12, B10, all live since decision 37; content batch 3: B7, B9, live since decision 38; content batch 4: B13, B14, B15, B16, B17, live since decision 39; content batch 5: C2, C3, C4, live since decision 40; content batch 6: C5, C6, C7, C8, live since decision 41) and `C1-variants.md` for C1 from the pack files, with the marker run on every test answer: every rung and variant as the student sees it, the wrong options and their reasons, the mark points and feedback lines, the model answers in Python and ERL, a table of test answers with the examiner's and the marker's marks, and the pack's judgement calls (`judgementCalls`). Each doc carries the pack's fingerprint; the gate fails when a doc is older than its pack. A pack goes live when Theo approves its doc (set `"status": "live"`, rebuild).

**How the marker works: `exam_marker.py`** (next to `harness.py`; `worker.js` loads it after `harness.py`). `mark_answer_json(code, question_json)` returns every mark point as awarded (1 or 0, `status: "auto"`) or `unsure` (`awarded: null`: the page then shows the model answer and asks "Does your answer do this?", and records the student's answer as self-marked, separately). Each test runs through `harness.run_code_limited` (2000 lines) with its inputs followed by its spare inputs. Mark points use reusable rules, not per-question code:

| Rule | Passes when |
|---|---|
| `input_stored` | at least `min` `input()` calls are assigned to variables (`distinctVars`: different variables); `names`: those variables; `nth` (batch 1): the nth `input()` in the code is stored (with `distinctVars`, in a variable the earlier ones weren't). A line written the wrong way round never counts as stored |
| `accumulates` | some variable is updated from itself (`x = x + …`, `x += …`) |
| `accumulates_in_loop` | as above, inside a loop (`atLeast` such variables); with `noResetInLoop`, not if it is also set to a constant in that loop |
| `if_tests_input_var` | an `if`/`elif` condition compares a variable that was assigned from `input()` |
| `loop_contains_input_and_work` | a loop body contains an `input()` call and at least one other statement |
| `finishes_on_stop` | each named test ends with no error, having used all its inputs (with `spareUnused`, none of its spare inputs) |
| `spare_unused` | the named test used none of its spare inputs (under follow-through, judged on structure: in the loop, the other inputs are only asked after the stop value has been checked) |
| `prints_number` | the output contains `value` as a number (7, 7.0, 7.00 and £7 all match) |
| `prints_expected_once_after_loop` | a top-level `print` of a variable comes after the last loop, and each expected number appears exactly once (only the structure, under follow-through) |
| `all` (EM4) | every check in `checks` passes |
| `passes_tests` | each named test meets everything it expects: no error, spare inputs unused, `expectNumbers`, `expectText`/`expectNotText`/`expectOutput`, `expectReturn`, `expectVars`, `expectFiles` |
| `prints_text` | each named test's text: `expectText` contained (ignoring case and spacing), `expectNotText` absent, `expectOutput` the whole output (under follow-through: each expected text is in a `print` somewhere) |
| `prints_expected` | each named test prints every one of its `expectNumbers` (under follow-through: a value updated in a loop is printed in it) |
| `groups` | the tests in each group give the same output, and each group a different one (inclusive boundaries, which branch runs) |
| `prints_value` | a `print` uses the variable `name` outside the quotes (and the named tests' text appears) |
| `var_holds` | after the run, each test's `expectVars` hold their values ("store it in the variable `loud`") |
| `uses_name` | the given identifier `name` is used (renaming it loses the mark, ER 2024) |
| `compares` | an `if`/`while` condition compares `name` (with one of `values`, if given) |
| `defines_function` | a function `name` with `params` parameters |
| `param_not_input` | the function's parameters aren't overwritten by `input()` |
| `returns` | the function returns a value, and each call test (`call: { name, args }`) gets `expectReturn` |
| `calls_given` | the given function is called, not redefined (B9); batch 3: `args` (called with those values; a variable set to a constant counts), `argFromInput` (its first argument is a value read from `input()`), `allowDefined` (the answer's own function, called) |
| `file_contains` | after each named test, its `expectFiles` hold that text (the test's `files` are made first; every test starts with clean files) |
| `call_in_loop` | a call to `name` (e.g. `randint`) is inside a loop (`count`, batch 4: at least that many) |
| `randint_range` | `randint(lo, hi)`, within `tolerance` (an off-by-one range accepted, OCR 2023) |
| `repeat_count` | the named tests repeat `count` times (`by` inputs used, output `lines`, `either`, or `products`: the lines holding the test's `expectNumbers`, read from the number each line ends with, each counted once, so a heading doesn't count), within `tolerance` |
| `loop_test_compares` | a `while` test compares something with `value` (or, batch 1, with the variable `name`); a `while True` loop counts through an `if` with a `break` |
| `update_in_if` | a variable is taken away from itself inside an `if` (`op: "add"`: added to, batch 1; `atLeast`: the `if` tests "at least n", `>= 50` or `> 49`; with `noResetInLoop`, not one reset in the loop) |
| `any` (batch 1) | one of the checks in `checks` passes |
| `has_loop` | there is a `for` or `while` loop (`withInput`: one with an `input()` inside it) |
| `range_count` | a `for … in range(…)` with numbers runs `count` times |
| `counter_used_in_loop` | a `print` inside a loop uses the loop's counter (the `for` variable, or a variable in the `while` test) |
| `prints_in_loop` | a `print` inside a loop shows a value read from `input()` |
| `init_before_loop` | a variable is set to `value` (0) before a loop that uses it, and not set back to a number inside it (`atLeast`, or `names`) |
| `loops_over` | every item of the array `name` is visited: `for x in name`, `range(len(name))` or `range(length)` from 0, or `while i < len(name)` |
| `shows_text` | `text` is shown, as whole words, ignoring case and spaces at the ends: in the prompt of an `input()` or in a `print()` (`withInputVar`: a `print()` that also shows a value read from `input()`) |
| `prints_nothing` | the named tests ran and showed nothing (so a mark can be judged on the code instead) |
| `indexes_with_counter` (batch 2) | the array `name` is indexed by the loop's counter (`temps[i]` in a `for` or `while` loop), or a for-each goes over it using the item itself; `for t in temps: temps[t]` (the item used as a position, ER 2024) doesn't count |
| `compares_bound` (batch 2) | a condition tests "at least n" (`atLeast`: `x >= n`, `x > n - 1`, `n <= x`) or "at most n" (`atMost`), whole numbers; with `of`, the value compared is one item of that array, not the whole array |
| `input_not_cast` (batch 2) | an `input()` is stored and no `int()`/`float()` is round any `input()` (a PIN kept as text) |
| `adds_terms` (batch 2) | at least `count` values added together (`a + b + c`), or a total built up in a loop |
| `assigns_op` (batch 2) | the variable `name` is given a value worked out with `op` and the number `value` (`cost = area * 15`) |
| `prints_variable` (batch 2) | a `print` shows a variable, not only text |
| `stores_in_array` (batch 2) | a value is stored back into an item of the array `name` (`prices[i] = prices[i] + 1`) |
| `assigns_call` (batch 3) | the variable `name` is given the result of a call to `func` (`tax = vat(40)`); a line written the wrong way round (`vat(40) = tax`) doesn't count |
| `computes_with_params` (batch 3) | inside the function `name`, an `op` works on two different parameters (`length * width`), or with `value`, on a parameter and that number (`hours * 60`) |
| `prints_param` (batch 3) | a `print` inside the function `name` shows one of its parameters (a procedure that outputs) |
| `no_input_in_function` (batch 3) | the function `name` exists and has no `input()` inside it |
| `not` (batch 3) | the check in `check` fails (to judge a mark on the code when, say, the parameters are overwritten) |
| `returns_or_prints` (batch 3) | each call test gets its `expectReturn`, returned, or printed instead as the only number output |
| `loops_input_times` (batch 5) | a loop runs as many times as the number typed in (the first stored input, or `nth`): `range(n)`, `range(0, n)`, `range(1, n + 1)`, or a `while` loop whose test uses `n` |
| `average_after_loop` (batch 5) | after the loop (not inside one), a total built up in a loop is divided by the count: `by` `"input"` (a value typed in) or a number |
| `prints_message` (batch 5) | a `print` shows some text and a value together |
| `sets_constant` (batch 5) | a variable is set to the number `value` at the top level (a rung 4 step before any loop is written) |
| `indexes_2d` (batch 4) | a 2D index `name[r][c]` whose row and column match `row` / `col`: a number, `"counter"` (a loop's counter), `"any"`, or `{ "input": k }` (the variable the kth input is stored in); `every`: all 2D indexes match; `colsCover`: the constant columns used with that row cover them all (or `sum(name[row])`) |
| `loops_over_row` (batch 4) | a loop over one row: `for x in rain[2]` or `range(len(rain[2]))`; batch 6: `row` `{ "input": k }` is the row typed in |
| `uses_row` (batch 4) | row `row` of the 2D array is used (`name[row]`, `name[row][…]`, `sum(name[row])`) and no index uses another row |
| `casts` (batch 4) | at least `count` calls to `func` (`int`, `float`, `str`) round the variable `name` (or a for-each item over it; for `str`, an f-string counts), or (`input`) round an input |
| `adds_names` (batch 4) | one `+` expression (or f-string) uses every variable in `names` |
| `opens_file` (batch 4) | `open()` with the file `file`, or (`paramOf`) a parameter of that function as the name, in `mode` (no mode counts as `"r"`) |
| `closes_file` (batch 4) | `f.close()` is called, or the file is opened in a `with` block (no mark point uses it since decision 42) |
| `writes_value` (batch 4) | a write to a file (`f.write`, or `print(…, file=f)`) uses a parameter of `paramOf`, or (`input`) a value read from `input()` |
| `reads_file_loop` (batch 4) | the file is read a line at a time in a loop: `for line in f` (or `readlines()`), or `readline()` in a `while` loop |
| `running_extreme` (batch 4) | a running highest (`find: "max"`) or lowest (`"min"`): in a loop, an `if` compares a value with the variable and stores the value; `compareOnly`; `alsoSets` (the same `if` also sets something from that array: the name); `safeStart` (a number start must be ≥ it for a lowest, ≤ it for a highest) |
| `stores_random` (batch 4) | the variable `name` is set from `randint`, `choice` or `randrange` |
| `random_index` (batch 4) | an item of the array `name` is picked by a random index (or `random.choice(name)`) |
| `shows_random` (batch 4) | inside a loop, an `input()` prompt or a `print()` shows a value made by `randint` |
| `compares_product` (batch 4) | an `if` compares with `a * b`, or a variable holding it |
| `prints_after_loop` (batch 2) | a `print` comes after the last top-level loop (text or a value); with `notInLoop`, no `print` inside a loop as well (Found or Not found shown once) |
| `compares_len` (batch 6) | a condition compares `len(…)` with the number `value` (`len(pin) != 4`) |
| `compares_all` (batch 6) | one variable is compared with every value in `values`, written out each time (`c != "A" and c != "B" …`), or with `in` / `not in` a list of them |
| `compares_expr` (batch 6) | a condition compares with `a op b` (`op` `"+"`, `"*"` or `"-"`, two variables), or a variable holding it |
| `compares_cell` (batch 6) | a condition compares a cell of the table `name` in column `col` (`table[i][col]`, or `row[col]` in a for-each over the table) with a value typed in (`with` `"input"`, the default) or the text `with` |
| `compares_after_loop` (batch 6) | an `if` that isn't inside a loop compares two totals built up in a loop |

EM4's general additions: a question (or a test) can have **`given`** code that runs before the answer (a test's own replaces the question's, so a hard-coded answer fails); a test can **`call`** a function (only the answer's definitions run first, so code outside the function doesn't stop it), create **`files`**, and give **`random`** a fixed sequence (`randint`, `choice`, `random`). Any check can name mistakes that lose it (`failIf`) and a rule to judge it on under follow-through (`structure`). Two B3 mistakes are named: `missing-variable` (`x >= 1 and <= 10`: Python can't read it, so the variable is put back for marking and the mark that needs it is lost, with its own line; not a syntax slip) and `or-constant` (`x == "a" or "b"`, always true). `=>` and `=<` are repaired as syntax slips (penalised once).

Content batch 1's general additions: a test's **`expectLine`** (the text on one line of the output, ignoring case and every space: "one message"), a fourth named mistake, `stop-zero-gt` (`while x > 0` when the question says until 0 is entered: never accepted, decision 35; a check names it with `failIf`, since tests without negative numbers can't see it), and a third, `wrong-way-round` (`input("…") = x`: Python can't read it, so the line is turned round for marking; `x` doesn't count as stored, so only the mark that names it is lost, with its own line, and it is not a syntax slip). A Read the ERL item can take its answer from the program's last line (`lastLine`) or from how many lines show a text (`countOf`), checked against a run by the gate (`exam.js` `readShown`). The ERL view writes out `+=` and keeps a space between the values of a `print` with several.

Content batch 2's general additions (B5, B11, B12, B10): **`expectLine`** also ignores colons (`Your score is: 42` counts for `Your score is 42`), and a text ending in a number must match the whole number (`Bags: 5` isn't found in `Bags: 5.375` or `Bags: 53`, but is in `Bags: 5.0`); a test's **`expectCase`** is text that must appear with its case exactly as written (upper case output: `TIME FOR LUNCH`). Two reruns, as the exam ignores casting: text joined to a number with `+` (or `+=`) and no `str()` makes Python stop, so the answer is run again with `str()` added where exactly one side is text; if that runs, the marks stand with the note `str-added` ("Your answer would get the marks in the exam… put str() round a number before joining it to text with +, or use a comma"). And `x` for times (`2 x miles`) is repaired to `*` as a syntax slip (penalised once; outside strings, and never next to a keyword such as `for x in`). The ERL view shows ERL's own forms: `//` as `DIV`, `%` as `MOD`, `**` as `^`, `len(x)` as `x.length`, `.upper()` as `.upper`, slices as `left(n)`, `right(n)` and `substring(start, length)` (quoted text untouched), and a `range` end of `x + 1` as `x`. Decision 37: an f-string is shown as text joined with `+` and `str()`; ERL has no for-each loop, so code with one (`for t in temps:`) is shown in Python, line for line, with the line "ERL has no for-each loop, so this is shown in Python." (a model answer keeps a hand-written ERL translation where it has one); and a Complete gap whose answer is text in quote marks is shown as text, not wrapped in `str()` (`exam.js` `fillErl`). The review docs show each test's `expectCase`.

Content batch 3's general additions (B7, B9): any call written on the left of the `=` (`vat(40) = tax`, not only `input()`) is turned round for marking with the note `wrong-way-round`, and the variable doesn't count as stored. Two more syntax slips are repaired and penalised once: a space in a `def` name (`def to Minutes(` is joined up) and a given function called without brackets (`vat 40` becomes `vat(40)`, only for the functions the question's `given` code defines). A question with **`showGiven`** shows its `given` code on the paper under "Already written:", in ERL (Python with "Show in Python"). Content batch 5's general additions (C2–C4): `compares_bound` reads a chained comparison (`11 <= age <= 16`) as its two halves and, with `inFunction`, counts only the conditions inside that function. The gate's rung 4 step and rung 3 gap checks, and the named-mistake check, now cover every combination pack (C2 on list their mistakes, as block packs do). A combination Fill rung with given code (C3's arrays) runs it before the completed program in the browser, as the marker does. Content batch 6's general additions (C5–C8): a seventh named mistake, `count-reset` (decision 41: a count or total set back to a value inside the loop that adds to it, so a mark point can give that its own feedback line), a sixth, `and-or-swapped` (a range check whose `and` can never be true, `x < 11 and x > 18`, or whose `or` is always true, `x >= 11 or x <= 18`); `compares_bound` `eitherWay` (the test for a wrong value counts, with the same boundary: `age < 11` for "at least 11"); `running_extreme` `alsoSets: "*"` (any other variable set in the same `if`: the winner's name); `loops_over_row` `row: { "input": k }` (`for s in sales[shop]:`); and a rerun: an uncast `input()` compared with `==` / `!=` with a sum or product (or a variable holding one) never matches but doesn't crash, so the answer is run again as if `input()` were cast and, if more tests pass, the marks stand with the int note. The missing-variable repair now puts the variable back after every `and` / `or` (`c != "A" and != "B" and != "C"`), not the word `and`.

Content batch 4's general additions (B13–B17): forms the exam accepts but Python can't run are rewritten for marking, with a note and no penalty: ERL's 2D index `marks[i, 2]` (as `marks[i][2]`, note `erl-index`), ERL's `random(1, 6)` (as `random.randint(1, 6)`, note `erl-random`) and a missing `import random` (put in, note `import-added`). The str-added rerun only counts a number + text when the code joins a quoted text with `+` somewhere, so adding a table's text values without casting stays a real mistake. The ERL view shows `g[i][j]` as `g[i, j]`, `random.randint(a, b)` as `random(a, b)` and `import random` as a comment; Python file code (a mode, `readline`, `write`, `with open`) is shown in Python with a note (as a for-each is), and a Read the ERL rung can carry its own hand-written ERL (`activity.erl`) while the gate runs the Python behind it. A question with **`keepCasts`** (all of B14) shows `int()` / `float()` round `input()` in its ERL view; the page and the review tool pass each question's options as `erlOpts(q)`. The ERL view writes a `def` whose body returns nothing as `procedure … endprocedure` (decision 38: a question with **`subprogram`** `"function"` or `"procedure"` shows every `def` as that instead, so a student's function that prints by mistake is still `function … endfunction`; all of B7's questions say which they ask for), and puts each end line (`endif`, `endfunction` …) straight after its block, before any blank line.

The 2026 paper's additions (decision 42): closing a file is never a mark (a question with **`closeNote`** adds the note `no-close` when a file is left open, and a test still reads what was written). **`prints_result`** accepts an output inside the loop or after it, as long as the last value shown is right; questions whose wording says "after" keep the old rules. A mark point's **`ownTotals`** (`counting`, `lose`, `sensible`) keeps a compare or output mark when only the student's own count or total is wrong, and takes the counting mark instead. A question with **`offByOne`** accepts a loop one item too far or too short (notes `off-end`, `one-short`); a Fix rung still fails on it. A file name with one quote mark missing loses only the open mark (note `filename-quotes`). New rules: `shows_totals`, `counts_filled`, `prints_counts`, `compares_counts`, `outcomes_follow`, `adds_only_valid`, `multiplies_inputs`, `opens_before_write`, `writes_result`, `compares_input_with_picked`.

`dependsOn` withholds a point whose earlier point wasn't awarded; `followThroughOn` judges a point by code structure only when an earlier point was lost; `penaliseOnceOn` is the point that loses one mark when a slip was repaired. The six requirements found by running the approved test answers:
1. **Missing `int()`:** a TypeError or timeout is rerun with `input()` returning numbers; if that fixes it, the marks stand, with the note "Your answer would get the marks in the exam. In real Python, add int() around input()." (A6: 6/6.)
2. **Missing quotes:** a bare name that is one of the question's `expectedWords` (`yes`, `stop`) and never assigned is treated as that text, penalised once (A5, B4: 5/6).
3. **Infinite loops:** a timeout means the loop doesn't stop; it fails the stop rules, but the other points are still marked.
4. **NoMoreInput** before the stop value: the loop doesn't stop on the stop value.
5. **Numbers, not wording:** output is matched as numbers, not exact text.
6. **Spare inputs:** using one is the evidence that a program asked for more after the stop value.

**No double penalty, and named mistakes (EM1b, decision 21).** When a loop's stop test is wrong, the points that depend on the loop stopping follow through on it (`followThroughOn`) and are judged on structure, so one mistake loses one mark: Theo's quiz answer with `while team != "" or team != "stop":` is 5/6 (only BP3 lost), not 4/6. A mark point can also list mistakes the marker can name (`misconceptions`: `{ id: feedback }`); when the point is missed and the mistake is in the answer, its own line replaces the usual feedback. The one mistake so far is `always-true-or`: a test like `x != "" or x != "stop"`, which is always true ("Your loop never stops…").

**Syntax repairs.** If the code doesn't parse, the marker adds a missing `:` and turns `=` into `==` in `if`/`elif`/`while` conditions, marks the repaired code and penalises once (note `syntax-fixed`). If it still won't parse, every point is "check yourself". Rung 4 uses the same rules through `check_step` (no penalties: it is practice with Run allowed).

**The gate: `node tests/exam-mode.js`** (local Python, like `tests/validate.js`). For every pack it checks the data (the kind, status, three variants of rungs 1–4 and a 3–4 question pool, each activity's shape, rules exist, every test answer's marks match its question's mark points and add up, block ids exist), that every model answer in every variant scores full marks and passes every test, that the marker agrees with the examiner on **at least 95% of mark points per question** (decision 5) and on every full-marks answer exactly, every Fix rung (the corrected code passes; the code as given, each fix alone and each wrong fix fail), every Complete answer, Read the ERL answer, skeleton and rung 4 step, and that every named mistake of a block pack is used and has a rung 5 test answer. It also tests each new marker rule with passing and failing answers, the variant rotation, the pool, draft packs and the Preview, and homework per rung. Since EM4 it is 442 of 442 mark points (C1's original questions still 148 of 148, C1's variants and Concert tickets 130, B3 164), and every extra sanity check passes (among them break-style bowling 6/6, missing colon 5/6, `+=` café 4/4, f-string quiz 6/6, and the always-true `or` in the café, bowling and quiz). It also checks rung 1's data (one right line per bullet, the examiner pairs agree with the test answers' marks) and tests the page's own logic in `exam.js` (Decode marking, gaps, the ERL view, the scores, the landing page's progress, the tutorial). Run it after any change to `exam-mode.json` or `exam_marker.py`.

**Saving to the server (EM2, backend mode).** `exam.html` loads `config.js` and `backend.js` like the other student pages, and each recorded attempt also goes into backend.js's outbox as a row of `exam_attempts` (`ExamMode.toServerRow`; student-api `add_exam_attempts`), so work done offline is sent later and a resent row is saved once (`record_id`). A full question with "check yourself" points is sent when the last one is checked, or when the student leaves the question. Opening the model answer sends an `exam_model_seen` event (decision 9: the server then refuses later tries at that question, and the database checks it too); finishing the tutorial sends `exam_tutorial_seen`. When the page opens, the server's records (`get_exam_progress`, no code) are merged with this browser's by `record_id`, so Exam Mode on another computer shows the same landing cards and My exam scores; the first time, any EM1 records kept only in this browser are sent. The code of an attempt that lost marks is sent (and kept 30 days, like a failed practice attempt's); the marks, notes and "Say it simply" stay until the class ends. Deleting a student or a class, or "Delete everything saved for me", deletes their Exam Mode attempts. Local mode is unchanged.

**Marking stays in the browser (decision 2), and the server trusts it.** The server checks each row's shape, ranges and sums (the total is the awarded points; `auto_total` and `auto_max` count only the auto-marked ones; one point per mark), but doesn't re-mark the answer. So a determined student could send made-up marks: the Exam Mode leaderboard and homework figures (EM3) trust the browser's marking, as passes do on the rest of the site. This is accepted for the pilot.

**The class switch (EM2).** `classes.exam_mode`: null follows the stage (on for GCSE, off for KS3 and A-level); a teacher on the class (owner or co-teacher) can set it on or off on the Exam Mode page or in the class's settings on the Classes page (teacher-api `set_exam_mode`). The rule is `ExamMode.examModeOn` in `exam.js` and `public.exam_mode_effective` in SQL, checked against each other. In backend mode the student's menu button and `exam.html` only show when it is on ("Exam Mode isn't switched on for your class. Ask your teacher."); local mode always shows it.

**The teacher's Exam Mode page (EM2, backend mode).** For the class chosen at the top: the switch; a pack overview (one row per student: the rung reached by the landing card's rule, and the first-attempt and best % on the pack's full questions; sortable; a class average row); the most-missed mark points on each full question (from each student's first attempt, most missed first, with the always-true loop test as its own line); self-check and "Say it simply" rates per question; and one student's attempts (select a name: newest first, each mark point ✓ or ✗ and auto or self, notes, time, and the code of attempts that lost marks while it is kept). teacher-api works the numbers out (`exam-server.js`, with `exam.js` and `exam-mode.json`) and sends nicknames, numbers and question and mark-point ids only; code only in the one student's detail. A teacher tour step points at it.

**Records (in this browser).** Each attempt is kept under `pyPractice.exam.v1.<student id>`: question, rung, attempt number, `first`, each mark point's result and whether it was auto- or self-marked (and any named mistake), "say it simply" use, notes, the paste flag and the time; rung 1 is one record per part and rung 4 one per step. Whether the tutorial has been seen is kept there too. **My exam scores** shows each question's first-attempt and best score. After the model answer is opened, further tries at that question are practice only and aren't recorded. Paste flags use `paste-flag.js` as elsewhere but are kept with the Exam Mode records (the main site's paste log isn't changed).

**Getting it wrong and moving on, rungs 1–4 (EM3, decision 27).** Each step (rung 1's two parts, rung 2, rung 3, each rung 4 step) has Check, and after the first check Try again, Show answer and Next; Next is off until that first check. Next on a wrong step puts the correct version in first (rung 1's right lines and picks; rung 2's skeleton; rung 3's gaps, read from the rung question's model program; rung 4's code for that step, `code` on each step in `exam-mode.json`), so the next step starts from working code; the student's own version is what was recorded. The first check is the one that counts (decision 13): later checks are recorded as retries ("Correct on try 2" for the student only) until Show answer, after which that step's tries aren't recorded. Show answer is recorded with `exam_model_seen`, its `task_id` naming the question, rung and step (`C1-R4-r4-s2`): the question's id alone would make the server refuse every later step. At the end of rungs 1 and 4, a summary lists the steps shown or wrong first time, each with "Try this step again" (practice, never recorded). Rung 4's feedback names the lines a step adds; rung 3's names what each wrong gap should be. No database change.

**The Exam leaderboard (EM3).** A separate board (Exam Mode adds nothing to the main points, boards or certificates): "Exam leaderboard" in Exam Mode's navigation (backend mode; student-api `exam_leaderboard`), on the teacher's Exam Mode page and in its own section of the Leaderboards page. The rule is `ExamMode.examBoards` in `exam.js`, used by the server (`exam-server.js`) and the teacher view: for each student, the first attempt at each question and rung (each rung 1 part and rung 4 step too; retries never), its auto-marked points only (self-marked ones left out of scored and possible), "Say it simply" at half marks (possible in full), paste-flagged first attempts left out, and a question with no auto-marked point not counted. Average % correct (all time) and Most improved (last 7 days minus the 7 before, shown +12 or −3); a student appears once they have 5 such questions in the window (Most improved: 5 in each week). Ties share a place.

**Exam Mode homework (EM3).** "Exam Mode" is a section in the Homework form (`exam-mode` in the homework's units; "any unit" still means the practice units). One task = one rung or full question done (decision 30): rung 1 once both its parts are answered, rungs 2 and 3, rung 4 once every step is answered, and each full question. In the homework's time, the first time through counts (each part's first answer, added up), and doing the whole rung or question again counts only if it scores more than every earlier time (decision 9). The number of parts comes from `exam-mode.json` (`exam.js` `itemParts`), passed to `homework.js` as `partsOf` by student-api, teacher-api and the Exam Mode export. Task ids are `exam:<question>|<rung>`. Each homework starts afresh (EM3b, decision 29): attempts from before it was set neither count nor set the bar, so a question answered before can count again. A paste-flagged attempt never counts (it still counts as an earlier attempt, so retyping a pasted answer doesn't count). Self-marked and "Say it simply" attempts count as tasks. The rule is `homework.js` (`examTasks`, `progress`), so the student's card, student-api's reply after `add_exam_attempts` and the teacher's report agree; the report shows these tasks under "Exam Mode", with "Paste flagged" as elsewhere.

**Assignments (EM3).** The Assignments form has "Add an Exam Mode question" (each pack's rungs 1–4 and full questions); the question ids go in `task_ids`. Since EM3b (decision 29) the assignment's page, `practice.html?assignment=<id>` (where the home card and the "new assignment" reminder go), lists every item in the teacher's order: bank tasks as before, and each Exam Mode question as a link to `exam.html#asg/<assignment>/<question>`, which opens just that question at its rung (even when the class has Exam Mode switched off), saves its tries with the `assignment_id`, and comes back to the assignment's page. An Exam Mode question is done once every part of it (rung 1's two parts, each rung 4 step) has a try saved with the assignment, or had its answer shown (`exam.js` `assignmentItemDone`); student-api sends each open assignment's `exam_done`, joined in the browser with its own Exam Mode records. The assignment is complete only when every task is passed and every Exam Mode question is done. Every homework card links through (decision 30): a card with one section is a link to it (a unit opens `practice.html?unit=`, Exam Mode opens `exam.html`), a card with several has a link for each, and "Any unit" goes to the unit list. Open Exam Mode homework opens Exam Mode even when the class has it switched off. The teacher's assignment view shows each student's first-attempt and best score on its Exam Mode items.

**Reports and the export (EM3).** The Reports page has an Exam Mode section (each student's rung reached and first-attempt and best % per pack, then the most-missed mark points), and "Exam Mode (CSV)" exports three sections (`pack_score`, `mark_point`, and `homework`: each homework with the Exam Mode section, per student, by `homework.js`'s rule) with the columns in `TeacherData.EXAM_EXPORT_COLUMNS`. The numbers are `ExamMode.classOverview`, the same as the Exam Mode page's (teacher-api works them out with it too). The teacher view loads the class's Exam Mode rows (no code), homework and paste flags with the rest of its data.

**Paste flags (EM3, decisions 16 and 26).** A paste-flagged answer counts towards no score: the pack overview, the most-missed mark points, My exam scores, the leaderboard and homework. It still shows, labelled "Paste flagged", in My exam scores and the student detail. The Misconceptions page has one line, "Exam Mode mistakes are on the Exam Mode page", shown when the class has Exam Mode on.

**What Exam Mode doesn't do yet.** No variants or templates, secured score or revisiting (EM4), no rung progression, nudges, "you haven't done Level X yet" warnings or mixed sets yet, and only pack C1.

## Files

The `tools/add-<unit>-unit.js` scripts are records of how each unit was built, not a way to rebuild: each one refuses to add a unit that is already in `tasks.json`, and later changes (such as the archived rewrites in `tools/archive/`) were made to `tasks.json` after the older ones ran.

| File | Purpose |
|---|---|
| `index.html` | Home page: logo, tagline, and the student and teacher buttons (opens in the Dark theme) |
| `app.html`, `home.js` | Student view: joining or signing in (or the name screen), the grouped unit menu, links to My progress, Endless mode and Exam Mode |
| `assets/logo/` | The logos (main, wordmark and icon, each in a light and a dark version) |
| `practice.html`, `app.js` | Practice session for one unit, or Endless mode: task types, hints, the editor, the adaptive rules and their constants |
| `progress.html`, `progress.js` | Progress summary and skill drill-down |
| `leaderboard.html`, `leaderboard.js` | The student's class leaderboards (backend mode; see [Points and leaderboards](#points-and-leaderboards)) |
| `endless.html`, `endless.js` | Endless mode set-up: choosing units |
| `teacher.html`, `teacher.js` | Teacher view: a side menu of Students, Homework (backend mode), Assignments, Exam Mode (backend mode), Misconceptions (the workshop), Leaderboards, Certificates, Reports (exports, compare classes), Task browser (with teacher practice), Classes (with the class's Teachers panel) and Settings, plus one student's page |
| `secured.js` | The secured score of a unit and its colour bands, and the points and leaderboard rule (shared by the teacher view, the student view and the server) |
| `certificates.js` | The certificate rule: the six blocks, when a unit's floor reached 100%, and when a block is earned (shared by the teacher view and the server; see [Certificates](#certificates)) |
| `certificate.html`, `certificate.js` | One printable certificate (A4 landscape, no buttons), opened by the teacher view's Print button |
| `homework.js` | The homework counting rule, the teacher's form check and the dates (shared by the student pages, the teacher view and the server; see [Homework](#homework)) |
| `paste-flag.js` | The paste flag: a whole-program paste of 3 lines or more, or more than 8 lines into the editor, never the expected output; what a flagged task does in each phase (a skip; Clear code in an assignment) (see [Large paste flag](#large-paste-flag)) |
| `rules-review.json`, `review-rules.js`, `tools/review-rules.js`, `misconception-changes.md` | Newer misconception rules (added each term, after Theo approves them), the Needs review matching, the tool that works out each example's outputs and checks every rule, and the list of rules added (see [Adding misconception rules each term](#adding-misconception-rules-each-term)) |
| `supabase/functions/_shared/review-server.js` | teacher-api `review_candidates_for_class`: the class's failed checks from the last 30 days on the rules' tasks |
| `paste-details.js` | Each paste flag's details for the teacher's Students page: the next check on the task, the phase, lines and homework (shared by the teacher view's local mode and teacher-api) |
| `tour.js` | The student app's tutorial: the walkthrough, the reminders and Help (see [Tutorial](#tutorial-tourjs)) |
| `collapse.js` | Collapsible sections, shared by the student view's unit groups and the teacher view's sections (each remembered under its own localStorage key) |
| `task-view.js` | The Expected output box and example test (practice page and Task browser), and the task search |
| `task-browser.js` | The teacher's Task browser, with the model solutions (loaded by `teacher.html` only) |
| `tools/add-data-types-unit.js`, `tools/add-data-types-templates.js` | One-off: the Data types and casting unit's tasks and templates (each checks its results) |
| `tools/add-strings-unit.js`, `tools/add-random-unit.js`, `tools/add-lists-unit.js`, `tools/unit-tasks.js` | One-off: the Strings, Random and Lists units' tasks, built and checked by the shared `unit-tasks.js` |
| `tools/add-strings-templates.js`, `tools/add-random-templates.js`, `tools/add-lists-templates.js`, `tools/hand-templates.js` | One-off: those units' combined and from-scratch templates, checked by the shared `hand-templates.js` |
| `tools/add-functions-basic-unit.js`, `tools/add-functions-return-unit.js`, `tools/add-file-handling-unit.js`, `tools/add-arrays-2d-unit.js` | One-off: the two functions units', File handling's and 2D arrays' tasks (built with `unit-tasks.js`) |
| `tools/add-functions-templates.js`, `tools/add-file-handling-templates.js`, `tools/add-arrays-2d-templates.js` | One-off: those units' combined and from-scratch templates |
| `tools/add-validation-unit.js`, `tools/add-authentication-unit.js` | One-off: the Validation and Authentication units' tasks (built with `unit-tasks.js`) |
| `tools/add-validation-templates.js`, `tools/add-authentication-templates.js` | One-off: those units' combined and from-scratch templates |
| `tools/add-trace-tables-unit.js`, `tools/add-linear-search-unit.js`, `tools/add-binary-search-unit.js`, `tools/add-bubble-sort-unit.js`, `tools/add-insertion-sort-unit.js`, `tools/add-merge-sort-unit.js` | One-off: Trace tables' and the five searching and sorting units' tasks (built with `unit-tasks.js`, which also builds and checks trace and pick-the-missing-line tasks) |
| `tools/add-searching-sorting-templates.js` | One-off: those units' combined and from-scratch templates |
| `tools/add-recursion-unit.js`, `tools/add-scope-parameters-unit.js`, `tools/add-oop-classes-unit.js`, `tools/add-oop-methods-unit.js`, `tools/add-oop-encapsulation-unit.js`, `tools/add-oop-inheritance-unit.js`, `tools/add-debugging-unit.js` | One-off: the seven A-level units' tasks, explainers and coverage maps (built with `unit-tasks.js`) |
| `tools/add-a-level-misconceptions.js`, `tools/add-a-level-templates.js` | One-off: the A-level units' twelve new misconceptions, and their combined and from-scratch templates |
| `tools/add-records-tuples-unit.js`, `tools/add-stacks-queues-unit.js`, `tools/add-linked-lists-unit.js`, `tools/add-hash-tables-unit.js`, `tools/add-arrays-3d-unit.js` | One-off: the five A-level data structures units' tasks, explainers and coverage maps (built with `unit-tasks.js`) |
| `tools/add-a-level-data-structures-misconceptions.js`, `tools/add-a-level-data-structures-templates.js` | One-off: the data structures units' fifteen misconceptions, and their combined and from-scratch templates |
| `tests/sql/a-level-data-structures-units.sql` | SQL test for migration 0012 (the five data structures units in every unit check) |
| `tests/sql/class-sharing.sql` | SQL test for migration 0016: what a co-teacher, a removed co-teacher and a teacher with no membership can see and do |
| `tests/sql/certificates.sql` | SQL test for migration 0017: a teacher (owner or co-teacher) reads their class's certificates, a teacher outside the class reads none, and no teacher or anon can write them |
| `tools/debugging-gcse-tasks.js`, `tools/add-debugging-gcse-unit.js`, `tools/add-debugging-gcse-templates.js` | One-off: the Debugging (GCSE) unit's tasks (with their error questions, test sets and contexts), and its combined templates; each has `--check` (see [Debugging (GCSE)](#students-and-units)) |
| `tests/sql/debugging-gcse-unit.sql` | SQL test for migration 0020: every table that names a unit accepts `debugging-gcse`; a `WRONG_ERROR_KIND` attempt is stored; unknown units are still refused |
| `tests/sql/paste-flag-details.sql` | SQL test for migration 0019: the three paste details are null for every other event, only good values are kept, a teacher outside the class (or anon) can't read them, and no teacher can write them |
| `supabase/functions/_shared/exam-server.js` | Exam Mode on the server (migration 0021): checking and saving a student's rows, their own records, the class switch, the teacher's overview and one student's detail |
| `tests/sql/exam-mode.sql` | SQL test for migration 0021: the switch function, the Exam Mode events, `exam_attempts`' checks, nothing after the model answer, the assignment check, row-level security (owner, co-teacher, another teacher, anon), deletes cascading and code cleared after 30 days |
| `tests/sql/exam-reports.sql` | SQL test for migration 0023: the report's checks, 5 a day, row-level security and the delete cascade |
| `tests/sql/homework.sql` | SQL test for migration 0018: teachers on the class (owner or co-teacher) read its homework and progress and add or delete its homework; a teacher outside the class sees none; no teacher writes progress; anon can't read or write either; the paste_flag event |
| `tools/archive/print-commas.js`, `tools/archive/print-commas-templates.js`, `tools/archive/casting-words.js`, `tools/archive/replace-sep-end.js`, `tools/archive/replace-types-round-if.js` | Archived: one-off rewrites that were each run once (the printing rule's commas and casting, `sep=`/`end=`, and the Data types tasks that used `round()` or `if`), kept as a record. Nothing needs them to rebuild anything |
| `teacher-data.js` | Teacher view sums, filters, the secured score table and flags, the student page, the exports and data dictionary (no DOM, so it's tested in Node) |
| `misconceptions.json` | The fixed list of misconception ids, names and descriptions |
| `recheck.py` | Re-runs misconception matching over an exported full-data CSV |
| `tools/build-variants.js` | Stores each buggy variant's outputs in `tasks.json` |
| `tools/run-python.js` | Runs programs through `harness.py` with local Python (used by the tests and the build tools) |
| `tools/derive-templates.js` | Makes a template from every practice task (and lists any it couldn't, or any text to check) |
| `tools/worked-examples.js`, `tools/add-worked-examples.js` | The worked examples for "Show me how", and the tool that copies them into `tasks.json` |
| `tools/expand-template.js` | Makes template variants again from their id and seed, for `recheck.py` |
| `tests/fixtures/` | Saved data in the earlier format, and the export it gave (data-safety test) |
| `store.js` | Everything saved in `localStorage` (progress, attempts, level, button and placement logs), plus the theme and overlay controls shared by every page |
| `curriculum.js` | Units, skill lists and the level ladder (shared) |
| `styles.css` | Shared styles and the three themes' colour tokens |
| `tasks.json` | The task bank |
| `templates.json`, `templates.js` | Task templates, and the code that turns a template into a task |
| `worker.js` | Web Worker that loads Pyodide and runs code, and (Exam Mode) loads `exam_marker.py` and answers `mark` messages |
| `pyodide/`, `vendor/`, `editor-fallback.js` | The hosted copies of Pyodide, CodeMirror and supabase-js, and the editor's CDN fallback (see [Hosted files](#hosted-files)) |
| `harness.py` | Runs a program with test inputs and captures stdout (shared by the worker and the test script), in its own empty folder, with random numbers seeded from the first input; traces a program for trace tables (with a column for each attribute of the program's objects) |
| `checker.js` | Output comparison, plain-English error explanations, failure classification and misconception matching |
| `exam.html`, `exam.js` | Exam Mode (see [Exam Mode](#exam-mode)): its own header and navigation (Packs, Blocks, My exam scores), the landing page with a card per pack, the first-visit tutorial, the five rungs, and the records kept in this browser |
| `exam-mode.json` | Exam Mode's data, built from `exam-packs/` by `tools/build-exam-mode.js` (don't edit it by hand): the 17 blocks, the teaching order and the packs (all live: C1, B3, and content batch 1's B1, B2, B4, B6 and B8, approved in decision 35), each question with its rung, variant and activity, mark points, tests and test answers. Every page fetches it as `exam-mode.json?v=<version>` (`exam.js` `DATA_URL`) with `cache: "no-cache"`, so a push that changes the packs isn't served from a browser's cache: the version keeps the file in step with `exam.js`, and no-cache makes the browser check with the server each time (GitHub Pages otherwise lets it keep files for 10 minutes) |
| `exam-packs/` | Exam Mode's source: `base.json` (blocks, teaching order, pack order) and one file per pack (EM4) |
| `tools/build-exam-mode.js`, `tools/exam-review.js` | Merge `exam-packs/` into `exam-mode.json` and write its version (the first 10 hex digits of its SHA-256) into `exam.js`'s `DATA_VERSION` line (`--check`: has either drifted?); write the review docs in `docs/exammode/review/` (EM4) |
| `exam_marker.py` | Exam Mode's marker: marks a Python answer one mark point at a time with reusable rules (loaded by `worker.js` after `harness.py`, and by the gate) |
| `tests/exam-mode.js` | Exam Mode's gate: the data, the model answers, agreement with the examiner's marks (at least 95% per question) and the page's own logic |
| `docs/exammode/` | Exam Mode's decisions log and the planning copies of the prompt, the data and the reference marker (the live files are the ones at the top level) |
| `tests/validate.js` | Node test script (runs everything) |
| `tests/features.js` | Tests for placement, buttons, the classifier, matching, the export and `recheck.py` |
| `tests/simulate.js` | Simulation of the adaptive rules with made-up students |
| `tests/browser-check.html` | Optional in-browser check that uses the real Pyodide |
| `config.js`, `config.example.js` | The backend switch, project URL and public anon key (committed: no secrets), and a blank template |
| `backend.js`, `backend-rows.js` | Backend mode for students: sign-in, the cache and outbox, and record ⇄ row conversion |
| `teacher-backend.js`, `backend-import.js` | Backend mode for teachers: sign-in, classes, codes, PINs, and importing a full export |
| `backend/nickname-filter.json` | Words a nickname may not contain |
| `supabase/` | Migrations, Edge Functions and local config (`supabase/.temp/` is git-ignored) |
| `docs/SECRETS.md`, `docs/PRIVACY-NOTICE-DRAFT.md` | The Edge Function secrets (names only), and a privacy notice for the school to approve |
| `tests/backend-client.js`, `tests/sql/`, `tests/backend/` | Backend mode tests (see Testing) |

## Accessibility

- 18px base font, with A−/A+ buttons to change it. The setting is remembered.
- Light, Dark and High contrast (black, white and yellow) themes, all checked for WCAG AA text contrast, and a reading overlay. These are remembered too.
- Everything works from the keyboard:
  - visible focus rings and a skip link
  - **Ctrl+Enter** checks your answer
  - In the code editor, **Tab** indents and **Esc then Tab** leaves the editor
  - Parsons lines: **Enter** moves a line between lists, **Alt+↑/↓** reorders, **←/→** indents, **Delete** removes
- Task type is shown by a text label as well as a colour.
- Results are announced through an ARIA live region.

## Known limitations

- **Old progress is not carried over.** Progress saved by the previous version (per-category levels for Selection only) is ignored, so students start again.
- **The name is not a login (local mode).** Anyone using the browser can pick any name from the "Switch student" list. It is there to keep progress apart on a shared computer, not to secure it. Backend mode uses a code and PIN instead.
- **The teacher view isn't protected in local mode.** Anyone who opens `teacher.html` in a browser can see all the data saved in that browser (names, levels, attempts and code), and reset placements. The student pages have no link to it, but that only hides it: it is not a security control. Backend mode needs a teacher sign-in.
- **Progress is per browser, per computer (local mode).** Clearing browser data deletes it. To collect results, export the full data on each machine.
- **Backend mode: the rate limit is per school network.** `join-class` and `resume` allow 300 requests every 10 minutes per IP address (`RATE_LIMIT_HITS` in `supabase/functions/_shared/limits.ts`). A whole school usually shares one public IP, so this is set for several classes signing in at once; the per-student PIN lock (5 wrong PINs, then 15 minutes) is the main protection.
- **Backend mode: `config.js` is committed.** It holds only the project URL and the public anon key, which are safe to publish because row-level security protects the data. The service-role key and the three Edge Function secrets are never in the repository (see `docs/SECRETS.md`). `BACKEND_ENABLED` is `true`: the site uses the trial project's backend.
- **⚠ Decide before the trial starts: who can be a teacher.** Teacher sign-up is open: **anyone with a confirmed email address can create a teacher account** and make classes. A teacher only ever sees their own classes, but nothing limits who signs up. This must be decided before the trial starts (for example, allowing only the school's email domain, or turning sign-up off in Supabase once the trial teachers have accounts).
- **Backend mode: an 8-hour student session.** After 8 hours the student signs in again. Work done in between is kept in the outbox and sent after they do.
- **Backend mode: the local stack's CORS headers.** Locally, Supabase's gateway answers with `Access-Control-Allow-Origin: *`; the functions themselves allow only the origins in `supabase/functions/_shared/origins.js` (`https://pythonsandladders.uk`, `https://www.pythonsandladders.uk`, the old `https://theogoescoding.github.io` while the site moves, and `http://localhost:8000`), and refuse other origins with 403. `tests/backend-client.js` checks the list and the rule. The exact headers can only be checked on a hosted project.
- **Storage is limited to about 5 MB per site.** Every attempt is stored, with code and output for failed ones (cut to 2000 characters each), up to 3000 attempts per student. On a shared computer used by a whole class this can fill up. The teacher view warns at about 4 MB; export the full data regularly.
- **Very long outputs are cut short in the export.** The app matches misconceptions on the full output, but stores only the first 2000 characters. So `recheck.py` could disagree with the app for an attempt that printed more than that without being stopped (endless loops are matched on how they ended, not their output, so they're not affected).
- **Variant outputs come from local Python, students' from Pyodide.** Matching compares printed output and a short, version-independent error label, not Python's own error text. Even so, a variant whose output differs between Python versions could match slightly differently in the browser.
- **Misconception matching covers bank and placement tasks with buggy variants, and the variants made from them.** The hand-written templates (single-unit, combined, write-from-scratch) are classified but never matched.
- **No misconception ids yet for Output and sequence ideas** such as `sep=`/`end=` or the order of statements, so most of that unit's placement tasks have no variants.
- **Placement uses the highest level passed**, as the brief says, even if an earlier one was failed. For example, failing 2 but passing 5 starts at 5.
- **Internet is needed the first time.** Pyodide comes from the site (`pyodide/`), or from cdn.jsdelivr.net if that fails. If neither loads, the page says so and code can't be run.
- **Answers are visible to a determined student.** `tasks.json`, including the solutions and the hidden tests, is downloaded to the browser (in backend mode too: answers are still checked in the browser). No student page *shows* a model solution or a hidden test, but the data is there for anyone who opens the browser's developer tools.
- **Assignment work is kept per browser.** Which task is open, the answers so far and the ✓ marks on an assignment are kept in that browser only. The attempts themselves are saved to the server as usual, so the teacher sees everything, but a student who moves to another computer starts the assignment's tasks with empty answers.
- **Assignments need backend mode.** In local mode there are none.
- **Backend mode: deploy before publishing.** Each migration and the updated Edge Functions must be on the server before the website that uses them is published. Until 0008 is deployed (with `_shared/rows.ts` in `student-api`, `teacher-api`, `join-class` and `resume`), the server refuses all work in the two functions units, File handling and 2D arrays.
- **Files exist only while a program runs.** Each run starts in an empty folder, so a File handling program must write its file before reading it. That is how every task is written, but it also means students can't practise reading a file they made in an earlier run or on their own computer.
- **Random numbers repeat on purpose.** When code is run or checked, `random` gives the same numbers for the same test (see [Random numbers when code is checked](#random-numbers-when-code-is-checked)). Pressing Run again shows the same roll. A student who asks for random values in a different order from the task, or lists `choice()`'s items in a different order, fails even though the program is fine, so the tasks say exactly what to call and in what order.
- **Variants made from the bank need Python.** Their outputs are worked out by running them, so once a student has passed the bank tasks at a level, the next task waits for Pyodide to load (a few seconds on a first visit). If Pyodide can't load, only bank tasks and the hand-written templates can be set.
- **Variants change numbers and context words, not the whole story.** A variant of "Bus fares" is still about bus fares, with different ages and prices, and perhaps a different name or day. Text about a fixed thing (a rock, paper, scissors game, a canteen receipt) changes only through the hand-written lists in `tools/derive-templates.js`. The tool checks every variant runs and is consistent with its tests, and lists text numbers it couldn't account for, but a teacher should still read some variants for wording.
- **A passed task is never set again, even after a reset.** A student who resets their own progress gets new variants rather than the bank tasks they had passed.
- **Failed-attempt counts for old variants.** For attempts on template variants saved before fingerprints existed, the count for "Show me how" is rebuilt only for the hand-written templates (their variants can be made again without Python).
- **`recheck.py` needs Node.js for attempts on template variants.** Without it, those rows keep the app's matches.
- **Selection progress changed when the loop tasks moved.**
  - Passes on the moved tasks still count in a student's Selection history, but they no longer count towards Selection's "% of tasks passed".
  - A student partway through a moved task gets a new Selection task.
  - The `selection-in-loops` skill was removed from Selection. A skill state already saved for it is kept but no longer shown.
  - Those passes don't count towards Condition-controlled loops either, which starts with its own placement test.
  - A student who was halfway through a Selection placement test that included `sel-P9b` gets a replacement task for that step.
- **Tests check output, not how the code is written.** A program that gets the right output another way will pass. For example, a comment can't be checked, so Output and sequence tasks about comments are predict, fill or Parsons tasks.
- **Rounding output.** Maths tasks that round expect Python's `round()` output (e.g. `15.0`, not `15.00`), and say so in the description.
- **After a timeout, Python restarts.** The worker is stopped and a new one is started, and reloading Pyodide from the cache takes a second or two.
- **Error explanations are pattern-based.** Unusual errors get a general message that includes the Python error name. A raw traceback is never shown.
- **The plain text editor is the last resort.** If neither `vendor/codemirror/` nor cdn.jsdelivr.net loads, the app falls back to it, with no highlighting or line numbers.
- **The contrast check covers text, not the overlay.** A strong overlay over any theme lowers contrast, by the student's choice.
- **Template variants aren't hand-checked one by one.** The test script proves every variant's solution, expected output and starter are consistent, but a teacher should still read the templates for wording. In particular, "Write from scratch" and combined templates are hand-written; the 419 made from the bank are generated (see above).
- **Combined tasks move two levels.** A combined task's result counts in each unit it uses, so one fail in Endless mode can count towards a move down in two units.
- **Python versions differ slightly.** The test script uses your local Python, while the browser uses Pyodide 0.26.4 (Python 3.12).
- **Accessibility testing has limits.** Keyboard use has been tested automatically, but the app hasn't been tried with a real screen reader.

## 2026-12: pilot feedback (rows 1 and 3)

- **Times grid replaced.** `for-L10b` (nested loops and building a string) is replaced at Count-controlled loops level 10 by `for-L10e` "Times table target" (one loop). It lists `for-L10b` in `former_ids` as a replacement, so old work isn't moved onto it. Nested loops are still used at levels 5 to 9.
- **Exam Mode tiles (Students page).** A third tile row, **Exam Mode**, under Level: Below grade 4 (under 40%), Grade 4 (40–49%), Grades 5–6 (50–69%), Grades 7–8 (70–89%), Grade 9 (90%+). One unit is one student's one live pack, by its latest finished full question (mixed sets included, paste-flagged left out); packs with none aren't counted. The cut-offs are placeholders in `teacher-data.js` `EXAM_CUTS`. The tiles don't open anything. The Exam Mode page also has **How the class is doing**: one line per band (the same bands and cut-offs), and selecting a line opens that band's students and exam sets, each with the latest score on the set, lowest first, one band open at a time (	eacher-data.js examBandRows and examBandListHtml; the tiles' counts come from the same rows, so a band's number is its row count). The exam set grid, exam level pass rates, leaderboard, mark points and help use are under a closed **Look closer**. Rung pass rates need `teacher-api` redeployed (`exam.js` `classOverview` `rung_passed`).
