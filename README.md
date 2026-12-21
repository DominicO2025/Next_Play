# Taskflow — Kanban task board

Taskflow is a personalized, responsive Kanban board built for the Next Play Games software-development assessment. It uses a warm studio palette and a focused launch-room workspace for planning work without distracting, inactive navigation.

The app is built with React, TypeScript, Vite, and Supabase. It supports anonymous guest sessions, persistent tasks, drag-and-drop status updates, task creation and deletion, search, priority filtering, due-date indicators, summary stats, and clear empty/error states.

## Run locally

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal. With no Supabase configuration the app runs in a deliberately useful demo mode and persists data to the browser's local storage.

For a production build:

```bash
npm run build
npm run preview
```

## Connect Supabase

1. Create a free Supabase project and enable **Authentication → Providers → Anonymous Sign-Ins**.
2. Run [`schema.sql`](schema.sql) in the Supabase SQL Editor.
3. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` to the project URL and `VITE_SUPABASE_ANON_KEY` to the public anon key. Never use or commit a service-role key.
4. Deploy the folder to Vercel, Netlify, or Cloudflare Pages.

RLS limits every read, insert, update, and delete to `auth.uid() = user_id`. Anonymous sign-in happens automatically on first launch.

## Assessment deliverable notes

- Advanced features built: search and priority filtering, board summary/stats, due-date urgency indicators, responsive layout, and local demo fallback.
- Tradeoff: the UI is intentionally dependency-light (React/TypeScript plus Supabase's browser client), which makes it quick to deploy and inspect. A production version could add team members, comments, activity history, and realtime subscriptions.
- Live URL: _add after deployment_
- GitHub URL: _add after publishing the repository_

## Current controls

The active controls are intentionally limited to actions implemented in the current version:

- New task and column-level add buttons
- Drag-and-drop between board columns
- Search by title or description
- Filter by priority
- Clear filters
- Delete tasks

Inactive Inbox, Calendar, List, notification, and profile controls were removed so the interface does not present unfinished interactions.

## Deployment checklist

### GitHub

Push the repository without `.env.local`:

```bash
git add .
git commit -m "Complete Taskflow Kanban assessment"
git push
```

### Vercel

Import the GitHub repository into Vercel and add these environment variables under Project Settings → Environment Variables:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

Use `npm run build` as the build command and `dist` as the output directory. After deployment, test creating, moving, deleting, and refreshing tasks from the live URL.

### Assessment submission

Update the links in [`FINAL_SUBMISSION.md`](FINAL_SUBMISSION.md), export it as:

```text
firstname_lastname_task_manager_assessment.pdf
```

Upload the PDF to Google Drive and submit the share link through the assessment form.
