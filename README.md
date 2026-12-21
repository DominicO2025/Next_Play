# Taskflow — Kanban task board

Taskflow is a polished, responsive Kanban board built for the Next Play Games software-development assessment. It supports anonymous guest sessions, persistent tasks, drag-and-drop status updates, search, priority filtering, due-date indicators, summary stats, and clear empty/error states.

## Run locally

```bash
python3 main.py
```

Open <http://localhost:8000>. With no Supabase configuration the app runs in a deliberately useful demo mode and persists data to the browser's local storage.

## Connect Supabase

1. Create a free Supabase project and enable **Authentication → Providers → Anonymous Sign-Ins**.
2. Run [`schema.sql`](schema.sql) in the Supabase SQL Editor.
3. In `index.html`, set `window.SUPABASE_CONFIG.url` to the project URL and `anonKey` to the public anon key. Never use or commit a service-role key.
4. Deploy the folder to Vercel, Netlify, or Cloudflare Pages.

RLS limits every read, insert, update, and delete to `auth.uid() = user_id`. Anonymous sign-in happens automatically on first launch.

## Assessment deliverable notes

- Advanced features built: search and priority filtering, board summary/stats, due-date urgency indicators, responsive layout, and local demo fallback.
- Tradeoff: the UI is intentionally dependency-light (plain HTML/CSS/JS plus Supabase's browser client), which makes it quick to deploy and inspect. A production version could add team members, comments, activity history, and realtime subscriptions.
- Live URL: _add after deployment_
- GitHub URL: _add after publishing the repository_
