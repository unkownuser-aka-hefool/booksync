<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## BookSync Architecture

- **Stack:** Next.js App Router (16.x), TypeScript, Tailwind CSS v4, shadcn/ui, Supabase (Auth, Postgres, Storage, Realtime).
- **Layout:** `proxy.ts` (session refresh via `lib/middleware.ts`), `app/` (routes: `/`, `/auth/*`, `/dashboard`), `components/library/` (library UI), `components/ui/` (shadcn/ui), `lib/` (`client.ts`, `server.ts`, `middleware.ts`, `types.ts`, `utils.ts`), `supabase/schema.sql`.
- **Schema:**
  - `public.books`: `id`, `user_id` (default `auth.uid()`), `title`, `file_name`, `format` (`pdf`|`epub`|`mobi`), `file_size`, `storage_path` (unique), `created_at`, `updated_at` (trigger).
  - `public.reading_progress`: `user_id`, `book_id` (PK `(user_id, book_id)`), `location`, `percent`, `updated_at` (trigger).
  - Both tables have RLS (owner-only; progress requires book ownership), `authenticated` grants, and are in `supabase_realtime`.
- **Storage:** Private bucket `books` (50 MB limit, no MIME restriction). Object path: `{user_id}/{book_id}.{ext}`. Policies restrict access to the user's own folder.
- **Rules:**
  - Upload files directly from the browser to Supabase Storage (do not proxy file bytes through Next.js API routes).
  - Never use the Supabase secret/service-role key in client code. Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are exposed to the browser.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
