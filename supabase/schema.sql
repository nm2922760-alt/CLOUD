-- CLOUD database schema. Run this entire script in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.cloud_tasks (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  task_date date not null,
  priority text not null default 'متوسطة',
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.cloud_notes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null default '',
  note_date date not null,
  created_at timestamptz not null default now()
);
create table if not exists public.cloud_summaries (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  summary_date date not null,
  done_text text not null default '',
  pending_text text not null default '',
  reflection text not null default '',
  updated_at timestamptz not null default now(),
  unique(user_id, summary_date)
);

alter table public.cloud_tasks enable row level security;
alter table public.cloud_notes enable row level security;
alter table public.cloud_summaries enable row level security;

drop policy if exists "Users manage own tasks" on public.cloud_tasks;
create policy "Users manage own tasks" on public.cloud_tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage own notes" on public.cloud_notes;
create policy "Users manage own notes" on public.cloud_notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage own summaries" on public.cloud_summaries;
create policy "Users manage own summaries" on public.cloud_summaries for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists cloud_tasks_user_date_idx on public.cloud_tasks(user_id, task_date);
create index if not exists cloud_notes_user_date_idx on public.cloud_notes(user_id, note_date);
create index if not exists cloud_summaries_user_date_idx on public.cloud_summaries(user_id, summary_date);
