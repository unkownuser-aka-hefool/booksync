-- BookSync schema (run manually in the Supabase SQL Editor)

-- Tables
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  file_name text not null,
  format text not null check (format in ('pdf', 'epub', 'mobi')),
  file_size bigint,
  storage_path text unique not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reading_progress (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  book_id uuid not null references public.books on delete cascade,
  location text,
  percent real,
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

-- Keep updated_at current
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists books_set_updated_at on public.books;
create trigger books_set_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

drop trigger if exists reading_progress_set_updated_at on public.reading_progress;
create trigger reading_progress_set_updated_at
  before update on public.reading_progress
  for each row execute function public.set_updated_at();

-- Grants & Row Level Security
grant select, insert, update, delete on table public.books to authenticated;
grant select, insert, update, delete on table public.reading_progress to authenticated;

alter table public.books enable row level security;
alter table public.reading_progress enable row level security;

drop policy if exists "books_select_own" on public.books;
create policy "books_select_own" on public.books
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "books_insert_own" on public.books;
create policy "books_insert_own" on public.books
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "books_update_own" on public.books;
create policy "books_update_own" on public.books
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "books_delete_own" on public.books;
create policy "books_delete_own" on public.books
  for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "reading_progress_select_own" on public.reading_progress;
create policy "reading_progress_select_own" on public.reading_progress
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.books b
      where b.id = book_id and b.user_id = (select auth.uid())
    )
  );

drop policy if exists "reading_progress_insert_own" on public.reading_progress;
create policy "reading_progress_insert_own" on public.reading_progress
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.books b
      where b.id = book_id and b.user_id = (select auth.uid())
    )
  );

drop policy if exists "reading_progress_update_own" on public.reading_progress;
create policy "reading_progress_update_own" on public.reading_progress
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.books b
      where b.id = book_id and b.user_id = (select auth.uid())
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.books b
      where b.id = book_id and b.user_id = (select auth.uid())
    )
  );

drop policy if exists "reading_progress_delete_own" on public.reading_progress;
create policy "reading_progress_delete_own" on public.reading_progress
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.books b
      where b.id = book_id and b.user_id = (select auth.uid())
    )
  );

-- Private storage bucket "books" (50 MB limit, no MIME restriction)
-- Object path: {user_id}/{book_id}.{ext}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('books', 'books', false, 52428800, null)
on conflict (id) do update
set
  public = false,
  file_size_limit = 52428800,
  allowed_mime_types = null;

drop policy if exists "books_storage_select_own" on storage.objects;
create policy "books_storage_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'books'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "books_storage_insert_own" on storage.objects;
create policy "books_storage_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'books'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "books_storage_update_own" on storage.objects;
create policy "books_storage_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'books'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'books'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "books_storage_delete_own" on storage.objects;
create policy "books_storage_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'books'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Realtime publication
alter publication supabase_realtime add table public.books;
alter publication supabase_realtime add table public.reading_progress;
