# BookSync

A personal cloud library and ebook reader that lets you upload PDF, EPUB, and MOBI files and pick up reading from any device signed in to the same account.

## Features

- **Password Authentication** — Sign up, sign in, password reset, and protected routes powered by Supabase Auth and Next.js `proxy.ts` session refresh.
- **Direct Browser Uploads** — Multi-file drag-and-drop or file picker uploading directly from the browser to a private Supabase Storage bucket (`books`).
- **Library Management** — Search by title, filter by format (`All`, `PDF`, `EPUB`, `MOBI`), download via short-lived signed URLs, and delete with in-page confirmation.
- **In-Browser Reader** — Plain, distraction-free reader for **PDF** (`react-pdf`) and **EPUB** (`epubjs`, scripted content disabled) with arrow-key and button navigation.
- **Live Cross-Device Sync** — Realtime updates via Supabase Realtime for library changes and reading progress, with a "Continue from the other device?" prompt when another device moves ahead.

## Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling:** Tailwind CSS v4, shadcn/ui, Lucide icons, Sonner toasts
- **Backend:** Supabase (Auth, Postgres with RLS, private Storage, Realtime)
- **Readers:** `react-pdf` (`pdfjs-dist` worker) and `epubjs`

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase project values:
   ```bash
   cp .env.example .env.local
   ```

   | Variable | Description |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Your Supabase publishable/anon key (safe for browser use) |

   > Never put a Supabase secret/service-role key in client code or `NEXT_PUBLIC_*` variables.

3. **Run the database & storage schema:**
   Open your Supabase project's **SQL Editor**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and run it. This creates:
   - `public.books` and `public.reading_progress` tables with `updated_at` triggers
   - Row Level Security (RLS) policies restricting rows to each user
   - Private `books` storage bucket (50 MB limit) with per-user folder policies (`{user_id}/{book_id}.{ext}`)
   - Realtime publication entries for both tables

4. **Start development:**
   ```bash
   npm run dev
   ```

## Deploying to Vercel

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new).
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in **Project Settings → Environment Variables**.
4. In **Supabase Dashboard → Authentication → URL Configuration**, add your production URL (and `https://your-domain.vercel.app/dashboard`) to the allowed redirect URLs.
5. Deploy.

## Known Limits

- **MOBI is download-only** — MOBI files can be uploaded, stored, searched, and downloaded, but cannot be opened in the browser reader.
- **50 MB max file size** — Enforced both in the upload UI and on the private `books` storage bucket.
- **Online required** — Offline reading/caching is not supported.
