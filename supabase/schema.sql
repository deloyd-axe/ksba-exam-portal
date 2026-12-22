-- Supabase Postgres schema for KNUST School of Business Timed Quizzes
-- Run this once in Supabase -> SQL Editor on a new free Supabase project.

create table if not exists public.course_settings (
  course_slug text primary key,
  is_open boolean not null default true,
  duration_minutes integer not null default 30 check (duration_minutes >= 1),
  score_release text not null default 'immediate' check (score_release in ('immediate', 'hold')),
  max_attempts integer not null default 2 check (max_attempts >= 1),
  updated_at timestamptz not null default now()
);

create table if not exists public.exam_submissions (
  id uuid primary key default gen_random_uuid(),
  submission_ref text not null unique,
  course_slug text not null,
  course_title text not null,
  student_name text not null,
  student_email text,
  index_number text not null,
  attempt_number integer not null check (attempt_number >= 1),
  started_at timestamptz not null,
  submitted_at timestamptz not null default now(),
  duration_used_seconds integer not null check (duration_used_seconds >= 0),
  answered_count integer not null check (answered_count >= 0),
  score integer not null check (score >= 0),
  total_questions integer not null check (total_questions >= 1),
  percentage integer not null check (percentage between 0 and 100),
  shield_count integer not null default 0 check (shield_count >= 0),
  answers jsonb not null default '{}'::jsonb
);

create unique index if not exists idx_exam_submissions_unique_ref_attempt
  on public.exam_submissions (course_slug, index_number, attempt_number)
  where index_number <> '';

create index if not exists idx_exam_submissions_lookup
  on public.exam_submissions (index_number, course_slug, submitted_at desc);

alter table public.course_settings enable row level security;
alter table public.exam_submissions enable row level security;

-- Policies for public exam portal & admin dashboard
-- Note: tighten write/delete policies behind Supabase Auth when you add staff accounts.
drop policy if exists "Allow read course settings" on public.course_settings;
create policy "Allow read course settings"
  on public.course_settings for select to anon, authenticated
  using (true);

drop policy if exists "Allow upsert course settings" on public.course_settings;
create policy "Allow upsert course settings"
  on public.course_settings for all to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow insert submissions" on public.exam_submissions;
create policy "Allow insert submissions"
  on public.exam_submissions for insert to anon, authenticated
  with check (true);

drop policy if exists "Allow read submissions" on public.exam_submissions;
create policy "Allow read submissions"
  on public.exam_submissions for select to anon, authenticated
  using (true);

drop policy if exists "Allow delete submissions" on public.exam_submissions;
create policy "Allow delete submissions"
  on public.exam_submissions for delete to anon, authenticated
  using (true);
