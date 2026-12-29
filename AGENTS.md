# AGENTS.md — CampusHub

Instructions for AI coding agents working in this repository.

## Project Overview

**CampusHub** is a unified Student Study & Assignment Manager that solves the problem of students juggling assignments, deadlines, notes, and exam prep across separate apps.

- **Core Value**: Simple relational schema in **Supabase (PostgreSQL)**, full CRUD backed by a real database, and an **OpenRouter-powered AI Study Assistant** that reads live student data (courses, upcoming deadlines, and saved study notes) directly from Supabase on every request.
- **Demo Goal**: A teacher or reviewer should be able to add/update a course, assignment, or note, immediately ask the AI chatbot a question about it, and clearly see that the AI is grounded in real database records.

## Tech Stack & Project Location

- **Framework**: Next.js 15 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4
- **Database**: Supabase (`@supabase/supabase-js`, server-side only)
- **AI**: OpenRouter Chat Completions API (server-side only via `src/lib/openrouter.ts`)
- **Validation**: Zod (`src/lib/validation.ts`)
- **Markdown Rendering**: `react-markdown` + `remark-gfm` (safe escaping by default)
- **Active App Directory**: `D:\campus-hub` (moved off `C:` due to earlier disk-space limits)

## Commands

Run from `D:\campus-hub` (use `npm.cmd` in Windows PowerShell if script execution policy blocks `npm`):

- `npm install` — install dependencies
- `npm run dev` — start local dev server (`http://localhost:3000`)
- `npm run typecheck` — run TypeScript checks (`tsc --noEmit`)
- `npm run lint` — run ESLint (`next lint`)
- `npm run build` — production build (`next build`)
- `npm start` — start production server
- `npm run seed` — idempotently seed demo courses, assignments, and notes into Supabase (`scripts/seed.mjs`)

## Architecture Map

- `supabase/schema.sql` — creates `courses`, `assignments`, `notes`, `chat_messages`, indexes, `updated_at` triggers, and demo RLS policies.
- `supabase/seed.sql` — optional SQL Editor seed script.
- `scripts/seed.mjs` — idempotent Node.js seed script (preserves existing rows via `onConflict: "id", ignoreDuplicates: true`).
- `src/lib/types.ts` — shared domain types and exact status enum (`Pending` | `In Progress` | `Done`).
- `src/lib/supabase.ts` — server-side Supabase client helper + missing-table detection.
- `src/lib/validation.ts` — Zod schemas for all CRUD and chat inputs.
- `src/lib/api-utils.ts` — shared JSON error responses and Postgres/Supabase error mapping.
- `src/lib/context-builder.ts` — live Supabase context builder for English & Roman Urdu prompts.
- `src/lib/openrouter.ts` — server-side OpenRouter API client with timeouts and actionable HTTP 401/402/429 errors.
- `src/app/api/health/route.ts` — checks live Supabase table readiness & OpenRouter env config (never leaks secrets).
- `src/app/api/courses/**` — Courses CRUD (cascade delete removes linked assignments/notes).
- `src/app/api/assignments/**` — Assignments CRUD with filtering/sorting.
- `src/app/api/notes/**` — Study Notes CRUD with course/keyword filtering.
- `src/app/api/chat/route.ts` — persisted AI chat reading fresh DB context on every `POST`.
- `src/components/CampusHubApp.tsx` — main app shell (Overview + Live Status + Setup Banner).
- `src/components/views/{CoursesView,AssignmentsView,NotesView,ChatView}.tsx` — focused feature views.

## Environment Variables (`.env.local`)

Documented in `.env.example` (never commit `.env.local` or real keys):

- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_PUBLISHABLE_KEY` — publishable/anon key (works with demo RLS policies in `supabase/schema.sql`), **or** `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` for stricter server-only setups
- `OPENROUTER_API_KEY` — OpenRouter API key (server-side only)
- `OPENROUTER_MODEL` — configurable model slug (default `openai/gpt-4o-mini`)
- `OPENROUTER_APP_NAME` — `CampusHub`
- `OPENROUTER_SITE_URL` — `http://localhost:3000`

## Engineering Conventions

- Keep all Supabase and OpenRouter calls strictly server-side in API Route Handlers and `src/lib/*`.
- Never return hardcoded/mocked assignments or notes when the database is empty or unconfigured — surface setup/error banners cleanly.
- Use exact assignment status enum values: `Pending`, `In Progress`, `Done`.
- Surface `context_summary` metadata on every assistant response so evaluators can verify live DB grounding.
- Validate every API payload with Zod and keep SQL/queries strictly parameterized via `@supabase/supabase-js`.

## Verification Checklist

1. `npm run typecheck`, `npm run lint`, and `npm run build` pass with zero errors.
2. Run `supabase/schema.sql` in Supabase SQL Editor and verify `/api/health` reports `schema_ready: true`.
3. Optionally run `npm run seed` and confirm courses, assignments, and notes persist across page reloads.
4. Confirm all CRUD flows (create, edit, status change, cascade delete with warning) persist in Supabase.
5. Verify AI chat reflects live DB mutations and handles both demo prompts:
   - *"Mere next 3 days ke assignments ke mutabiq study schedule bana do"*
   - *"Operating Systems ke saved notes se 5 MCQs banao"*
6. Verify clear error messages when `OPENROUTER_API_KEY` is missing or invalid.
