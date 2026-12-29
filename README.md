# CampusHub — Student Study & Assignment Manager

A unified full-stack study hub built with **Next.js (App Router + TypeScript)**, **Tailwind CSS v4**, **Supabase (PostgreSQL)**, and **OpenRouter AI**.

Manage courses, deadlines (`Pending`, `In Progress`, `Done`), and Markdown study notes in one place—then ask the AI Study Assistant to generate study schedules and MCQs directly from your **live Supabase database**.

## Features

- **Courses (Full CRUD):** Add, edit, color-tag, and delete courses. Cascade deletes explicitly warn how many linked assignments and notes will be removed.
- **Assignments & Deadlines (Full CRUD):** Track title, description, due date/time, priority (`Low`, `Medium`, `High`), and status (`Pending`, `In Progress`, `Done`). Highlights overdue and next-3-days deadlines with quick inline status updates.
- **Study Notes (Full CRUD):** Markdown & plain-text notes linked to courses with keyword search, safe rendering, and one-click **"Generate 5 MCQs"** launcher.
- **OpenRouter AI Study Assistant:**
  - Server-side only (`src/lib/openrouter.ts`)—API keys never reach the browser.
  - Reads **live Supabase courses, active assignments, and relevant notes** on every message (`src/lib/context-builder.ts`).
  - Handles **English and Roman Urdu** prompts naturally.
  - Displays a collapsible **Live DB Context Used** panel under every AI response so teachers/reviewers can verify exact records loaded from Supabase.
  - Persists chat history in `chat_messages` with a Clear Chat button.

## Supabase Connection Requirements

1. **Supabase Account & Project** — Create a project at [supabase.com](https://supabase.com).
2. **Environment Variables** — Copy `.env.example` to `.env.local` and set:
   - `SUPABASE_URL` — Project Settings → API / Connect → Project URL (`https://<ref>.supabase.co`).
   - `SUPABASE_PUBLISHABLE_KEY` — your publishable/anon key (works with the demo RLS policies in `supabase/schema.sql`), **OR** `SUPABASE_SECRET_KEY` (`service_role` key) for stricter server-only setups.
   - `OPENROUTER_API_KEY` — API key from [openrouter.ai/keys](https://openrouter.ai/keys).
   - `OPENROUTER_MODEL` — e.g., `openai/gpt-4o-mini` (any OpenRouter model slug).
3. **Create Database Tables** — Open **Supabase Dashboard → SQL Editor → New query**, paste `supabase/schema.sql`, and click **Run**.
   This creates:
   - `public.courses`
   - `public.assignments`
   - `public.notes`
   - `public.chat_messages`
   - Indexes, `updated_at` triggers, and demo RLS policies.
4. **Seed Demo Data (Optional)** — Run:
   ```bash
   npm run seed
   ```
   *(Or paste `supabase/seed.sql` into the SQL Editor.)* This idempotently adds Operating Systems, Database Systems, Computer Networks, upcoming/overdue/done assignments, and rich study notes.

> **Security Note:** Never commit `.env.local` to Git. If an API key is ever pasted in chat or shared publicly, rotate it in your Supabase / OpenRouter dashboard when convenient.

## Quick Start

```bash
cd D:\campus-hub
npm install
npm run seed   # after running supabase/schema.sql in Supabase
npm run dev
```

Open `http://localhost:3000`.

### Windows PowerShell Note
If PowerShell blocks `npm` scripts, run `npm.cmd` instead (e.g., `npm.cmd run dev`).

## Demo Prompts to Try

- `"Mere next 3 days ke assignments ke mutabiq study schedule bana do"`
- `"Operating Systems ke saved notes se 5 MCQs banao"`
- `"Which assignments are overdue or high priority right now?"`
- `"Database Systems normalization notes ka short revision summary do"`

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run start` — Serve production build
- `npm run typecheck` — TypeScript verification
- `npm run lint` — ESLint check
- `npm run seed` — Idempotent Supabase demo data seed
