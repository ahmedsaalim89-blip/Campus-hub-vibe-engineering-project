-- CampusHub — Supabase PostgreSQL Schema
-- Paste and run this file in Supabase Dashboard -> SQL Editor.

-- Enable pgcrypto for gen_random_uuid() (usually enabled by default on Supabase)
create extension if not exists pgcrypto;

-- Auto-update updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Courses
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  code text,
  description text,
  instructor text,
  semester text,
  color text not null default '#4f46e5',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_courses_updated_at on public.courses;
create trigger trg_courses_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

-- 2. Assignments & Deadlines
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text,
  due_date timestamptz not null,
  status text not null default 'Pending' check (status in ('Pending', 'In Progress', 'Done')),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_assignments_course_id on public.assignments(course_id);
create index if not exists idx_assignments_due_date on public.assignments(due_date);
create index if not exists idx_assignments_status on public.assignments(status);

drop trigger if exists trg_assignments_updated_at on public.assignments;
create trigger trg_assignments_updated_at
  before update on public.assignments
  for each row execute function public.set_updated_at();

-- 3. Study Notes
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notes_course_id on public.notes(course_id);
create index if not exists idx_notes_updated_at on public.notes(updated_at desc);

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- 4. AI Chat Messages (persisted history + grounded context metadata)
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  context_summary jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_created_at on public.chat_messages(created_at asc);

-- Row Level Security (RLS)
-- NOTE: CampusHub runs as a single-student local demo without user auth.
-- These policies allow full CRUD via a Supabase publishable/anon key.
-- For production multi-user deployment, enable Supabase Auth and replace these
-- policies with user-scoped checks (e.g., auth.uid() = user_id).
alter table public.courses enable row level security;
alter table public.assignments enable row level security;
alter table public.notes enable row level security;
alter table public.chat_messages enable row level security;

drop policy if exists "campushub_demo_courses_all" on public.courses;
create policy "campushub_demo_courses_all"
  on public.courses
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "campushub_demo_assignments_all" on public.assignments;
create policy "campushub_demo_assignments_all"
  on public.assignments
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "campushub_demo_notes_all" on public.notes;
create policy "campushub_demo_notes_all"
  on public.notes
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "campushub_demo_chat_messages_all" on public.chat_messages;
create policy "campushub_demo_chat_messages_all"
  on public.chat_messages
  for all
  to anon, authenticated
  using (true)
  with check (true);
