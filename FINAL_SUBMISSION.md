# Taskflow — Task Manager Assessment

## Overview

Taskflow is a focused Kanban workspace for planning a product launch. The interface uses a soft neutral canvas, a compact purple accent, clear hierarchy, and small status/priority signals so the board feels calm while remaining information-dense.

Users can create tasks with a title, description, priority, status, and due date; drag tasks between **To Do**, **In Progress**, **In Review**, and **Done**; search by title or description; filter by priority; delete tasks; and see board-level totals, completed work, and due-soon tasks.

## Links

- Live frontend: **[add deployed Vercel/Netlify URL]**
- GitHub repository: **[add repository URL]**

## Database and security

The complete Supabase schema is in [`schema.sql`](schema.sql). It creates `public.tasks` with UUID IDs, anonymous `user_id` ownership, task metadata, timestamps, indexes, and an `updated_at` trigger. Row Level Security is enabled with separate select/insert/update/delete policies. Every policy checks `auth.uid() = user_id`, so anonymous guest users only see and modify their own tasks.

Supabase anonymous sign-in is initiated automatically when a configured app loads. The frontend uses only the public anon key; no service-role key belongs in the repository.

## Local setup

```bash
python3 main.py
```

Open `http://localhost:8000`. For a connected Supabase environment, enable Anonymous Sign-Ins, run `schema.sql`, and set `window.SUPABASE_CONFIG` in `index.html` with the project URL and public anon key. Without configuration, the app uses local storage demo data so the UI remains reviewable.

## Advanced features included

- Search across task titles and descriptions.
- Priority filtering for low, normal, and high tasks.
- Summary stats for all tasks, in-progress work, completed work, and due-soon/overdue tasks.
- Due-date labels with visual urgency states.
- Responsive layout for tablet and mobile widths.
- Useful empty states, loading/error notice handling, and a local demo fallback.

## Tradeoffs and future improvements

The implementation intentionally uses dependency-light HTML, CSS, and JavaScript to make the project easy to inspect and deploy as a static site. With more time, I would add Supabase Realtime subscriptions, team members and assignees, comments, a task activity timeline, and keyboard-accessible drag-and-drop. I would also move the Supabase configuration to deployment environment variables and add automated browser tests.
