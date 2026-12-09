-- "Something wrong with this question?" in Exam Mode.
--   - exam_reports: one row per report a student sends from a question page or its result: which question (exam level,
--     step, version), the attempt it was about if there was one, a type and an optional note of up to 300 characters. No
--     code. Only student-api writes a report and only teacher-api ticks it Done (both as the service role); teachers on
--     the class (owner or co-teacher) read their students' rows; students never read the table.
--   - A report changes no mark: nothing reads this table when marks, scores or leaderboards are worked out.
--   - 5 reports a student a day (the UK day). student-api checks first, with its message; the trigger is the backstop.
-- Deleting a student deletes their reports (on delete cascade), as it does their exam_attempts.
-- Additive only: no existing table, column, function or policy changes. Paper practice needs no new column (it is an
-- exam_attempts row with the note "paper-practice").
-- One transaction: if any statement fails, nothing changes.

begin;

create table public.exam_reports (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.students (id) on delete cascade,
  question_id text not null check (question_id ~ '^[A-Za-z0-9-]{1,40}$'),
  rung int not null check (rung between 1 and 5),                       -- the exam level
  step int check (step between 1 and 20),                               -- exam level 4's step, or 1's part; null otherwise
  version text check (version ~ '^[A-Za-z0-9]{1,4}$'),                  -- the question's version (A, B, C)
  attempt_id text check (attempt_id ~ '^x-[a-z0-9-]{1,40}$'),           -- exam_attempts.record_id; null before an attempt
  kind text not null check (kind in ('wording', 'mark', 'unclear', 'other')),
  note text check (char_length(note) <= 300),
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index exam_reports_student_id on public.exam_reports (student_id, created_at);

create function private.check_exam_report_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.exam_reports r
      where r.student_id = new.student_id
        and (r.created_at at time zone 'Europe/London')::date = (new.created_at at time zone 'Europe/London')::date) >= 5 then
    raise exception 'at most 5 question reports a day' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger exam_reports_limit before insert on public.exam_reports
  for each row execute function private.check_exam_report_limit();

-- ---------- Privileges and row-level security (as exam_attempts, 0021) ----------
revoke all on table public.exam_reports from anon, authenticated;
grant select on public.exam_reports to authenticated;
grant select, insert, update, delete on public.exam_reports to service_role;
alter table public.exam_reports enable row level security;
create policy "teacher reads own students' question reports" on public.exam_reports for select to authenticated
  using (student_id in (select private.my_student_ids()));

commit;
