# Taskflow — Task Manager Assessment

## Overview

Taskflow is a focused Kanban workspace for planning a product launch. The interface uses a warm studio palette—ink, coral, amber, and seafoam—with clear hierarchy and small status/priority signals so the board feels personal while remaining information-dense.

Users can create tasks with a title, description, priority, status, and due date; drag tasks between **To Do**, **In Progress**, **In Review**, and **Done**; search by title or description; filter by priority; delete tasks; and see board-level totals, completed work, and due-soon tasks.

## Links

- Live frontend: https://nextplay-ashen.vercel.app/
- GitHub repository: **[add repository URL]**

## Database and security

The complete Supabase schema is in [`schema.sql`](schema.sql). It creates `public.tasks` with UUID IDs, anonymous `user_id` ownership, task metadata, timestamps, indexes, and an `updated_at` trigger. Row Level Security is enabled with separate select/insert/update/delete policies. Every policy checks `auth.uid() = user_id`, so anonymous guest users only see and modify their own tasks.

Supabase anonymous sign-in is initiated automatically when a configured app loads. The frontend uses only the public anon key; no service-role key belongs in the repository.

### Full schema

```sql
create extension if not exists "pgcrypto";

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null check (char_length(trim(title)) > 0),
  description text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'in_review', 'done')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tasks enable row level security;
create policy "Users can view their own tasks" on public.tasks for select using (auth.uid() = user_id);
create policy "Users can create their own tasks" on public.tasks for insert with check (auth.uid() = user_id);
create policy "Users can update their own tasks" on public.tasks for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own tasks" on public.tasks for delete using (auth.uid() = user_id);

create index if not exists tasks_user_id_idx on public.tasks(user_id);
create index if not exists tasks_status_idx on public.tasks(user_id, status);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists tasks_touch_updated_at on public.tasks;
create trigger tasks_touch_updated_at before update on public.tasks for each row execute function public.touch_updated_at();
```

## Local setup

```bash
npm install
npm run dev
```

Open the Vite development URL shown in the terminal. For a connected Supabase environment, enable Anonymous Sign-Ins, run `schema.sql`, and copy `.env.example` to `.env.local` with the project URL and public anon key. Without configuration, the app uses local storage demo data so the UI remains reviewable.

## Advanced features included

- Search across task titles and descriptions.
- Priority filtering for low, normal, and high tasks.
- Summary stats for all tasks, in-progress work, completed work, and due-soon/overdue tasks.
- Due-date labels with visual urgency states.
- Responsive layout for tablet and mobile widths.
- Useful empty states, loading/error notice handling, and a local demo fallback.

## Tradeoffs and future improvements

The implementation intentionally uses dependency-light React and TypeScript to make the project easy to inspect and deploy as a static site. With more time, I would add Supabase Realtime subscriptions, team members and assignees, comments, a task activity timeline, and keyboard-accessible drag-and-drop. I would also add automated browser tests.
