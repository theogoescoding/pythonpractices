-- 0022: Exam Mode progress and mixed sets (prompt EM5; decisions 10, 11, 14 and 21). Adds only: two nullable columns
-- on exam_attempts and one check. Nothing existing changes, and every row saved before stays valid (both columns null).
--   - visit_id: which time through a rung or question an attempt belongs to (the page makes one id per visit). A rung
--     is passed on its completions' first checks (exam.js rungStatus), so a retry must be told from a new time through.
--     Null on rows from before EM5: their first attempt is that question's one completion.
--   - set_kind: 'mixed' for an answer in a mixed set (EM5): it counts for the leaderboard, homework and the pack's
--     secured score, not for rung progress, and the teacher sees mixed-set scores on their own. Only ever a full
--     question (rung 5). Null for everything else.
-- The existing grants (table-level) and row-level security policies cover the new columns as they are.
-- Until this migration is run, student-api and teacher-api save and read rows without the two fields
-- (exam-server.js newColumns), so deploying the functions first doesn't break anything.

alter table public.exam_attempts add column visit_id text check (visit_id ~ '^v-[a-z0-9-]{1,40}$');
alter table public.exam_attempts add column set_kind text check (set_kind = 'mixed');
alter table public.exam_attempts add constraint exam_attempts_mixed_is_full_question check (set_kind is null or rung = 5);
