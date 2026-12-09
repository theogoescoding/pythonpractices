-- "Something wrong with this question?" (migration 0023): exam_reports.
-- Runs in one transaction that is rolled back, so it leaves nothing behind. Each check raises an error if it fails;
-- with ON_ERROR_STOP, psql then exits non-zero.
-- Run against the local database, once 0016, 0021 and 0023 are applied there: node tests/sql/run.js exam-reports.sql
--
-- The checks: the type and the note's length; 5 a student a UK day; row-level security (teachers on the class read their
-- students' reports, another teacher sees none, no teacher writes them, anon reads nothing); deleting a student deletes
-- their reports.

\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
begin;

insert into auth.users (id, email) values
  ('0000003e-0000-0000-0000-000000000001', 'rep-p@example.test'),
  ('0000003e-0000-0000-0000-000000000003', 'rep-r@example.test');
insert into public.teachers (id, name) values
  ('0000003e-0000-0000-0000-000000000001', 'Teacher P'),
  ('0000003e-0000-0000-0000-000000000003', 'Teacher R');
insert into public.classes (id, teacher_id, name, stage) values
  ('0000003e-0000-0000-0000-00000000c1a1', '0000003e-0000-0000-0000-000000000001', 'Class P', 'gcse'),
  ('0000003e-0000-0000-0000-00000000c1a3', '0000003e-0000-0000-0000-000000000003', 'Class R', 'gcse');
insert into public.students (id, class_id, nickname, login_lookup, login_code_enc, pin_hash) values
  ('0000003e-0000-0000-0000-0000000057d1', '0000003e-0000-0000-0000-00000000c1a1', 'Student P1', 'rep-lookup-p1', 'enc', 'hash'),
  ('0000003e-0000-0000-0000-0000000057d3', '0000003e-0000-0000-0000-00000000c1a3', 'Student R1', 'rep-lookup-r1', 'enc', 'hash');

insert into public.exam_reports (student_id, question_id, rung, version, attempt_id, kind, note) values
  ('0000003e-0000-0000-0000-0000000057d1', 'B1-R2B', 2, 'B', 'x-abc-1', 'wording', 'odd character'),
  ('0000003e-0000-0000-0000-0000000057d3', 'C1-Q1', 5, 'A', null, 'mark', null);

-- The checks on a row.
do $$
declare bad text;
begin
  foreach bad in array array[
    $q$insert into public.exam_reports (student_id, question_id, rung, kind) values ('0000003e-0000-0000-0000-0000000057d1', 'C1-Q1', 5, 'dispute')$q$,
    $q$insert into public.exam_reports (student_id, question_id, rung, kind, note) values ('0000003e-0000-0000-0000-0000000057d1', 'C1-Q1', 5, 'other', repeat('x', 301))$q$,
    $q$insert into public.exam_reports (student_id, question_id, rung, kind) values ('0000003e-0000-0000-0000-0000000057d1', 'C1-Q1', 6, 'other')$q$]
  loop
    begin
      execute bad;
      raise exception 'accepted a bad report: %', bad;
    exception when check_violation then null;
    end;
  end loop;
end $$;

-- 5 a student a day: four more are taken, the sixth is refused; another day is fine.
insert into public.exam_reports (student_id, question_id, rung, kind)
  select '0000003e-0000-0000-0000-0000000057d1', 'C1-Q1', 5, 'other' from generate_series(1, 4);
do $$
begin
  begin
    insert into public.exam_reports (student_id, question_id, rung, kind) values ('0000003e-0000-0000-0000-0000000057d1', 'C1-Q1', 5, 'other');
    raise exception 'a sixth report in a day was accepted';
  exception when check_violation then null;
  end;
  insert into public.exam_reports (student_id, question_id, rung, kind, created_at)
    values ('0000003e-0000-0000-0000-0000000057d1', 'C1-Q1', 5, 'other', now() - interval '2 days');
end $$;

-- Row-level security.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"0000003e-0000-0000-0000-000000000001","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.exam_reports) <> 6 then raise exception 'teacher P should see the 6 reports of class P only, saw %', (select count(*) from public.exam_reports); end if;
  begin
    update public.exam_reports set done = true;
    raise exception 'a teacher changed a report directly';
  exception when insufficient_privilege then null;
  end;
end $$;
set local role anon;
do $$
begin
  begin
    perform count(*) from public.exam_reports;
    raise exception 'anon read exam_reports';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

delete from public.students where id = '0000003e-0000-0000-0000-0000000057d1';
do $$
begin
  if exists (select 1 from public.exam_reports where student_id = '0000003e-0000-0000-0000-0000000057d1') then raise exception 'reports kept after the student was deleted'; end if;
  raise notice 'exam_reports: all checks passed';
end $$;

rollback;
