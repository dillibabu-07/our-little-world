-- ============================================================
-- Our Little World 💗 — Shared Supabase Schema & RLS Policies
-- Run this entire script inside your Supabase SQL Editor.
-- Both authenticated users (Jaanu Akka & Thambi Dilli) get
-- equal permissions to view, add, edit, favourite, and delete.
-- ============================================================

-- 1. SHARED PHOTOS
create table if not exists public.shared_photos (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  storage_path text,
  caption text not null default '',
  description text default '',
  memory_date date,
  is_favourite boolean not null default false,
  added_by text not null check (added_by in ('Jaanu Akka', 'Thambi Dilli')),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. SHARED MEMORIES
create table if not exists public.shared_memories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  note text not null,
  memory_date date,
  image_url text,
  storage_path text,
  added_by text not null check (added_by in ('Jaanu Akka', 'Thambi Dilli')),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. SHARED SONGS
create table if not exists public.shared_songs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text default '',
  audio_url text not null,
  storage_path text,
  added_by text not null check (added_by in ('Jaanu Akka', 'Thambi Dilli')),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS) on every table
alter table public.shared_photos enable row level security;
alter table public.shared_memories enable row level security;
alter table public.shared_songs enable row level security;

-- Equal policies for all authenticated users (shared home for both)
-- Photos
create policy "Auth users can read photos" on public.shared_photos for select to authenticated using (true);
create policy "Auth users can insert photos" on public.shared_photos for insert to authenticated with check (true);
create policy "Auth users can update photos" on public.shared_photos for update to authenticated using (true) with check (true);
create policy "Auth users can delete photos" on public.shared_photos for delete to authenticated using (true);

-- Memories
create policy "Auth users can read memories" on public.shared_memories for select to authenticated using (true);
create policy "Auth users can insert memories" on public.shared_memories for insert to authenticated with check (true);
create policy "Auth users can update memories" on public.shared_memories for update to authenticated using (true) with check (true);
create policy "Auth users can delete memories" on public.shared_memories for delete to authenticated using (true);

-- Songs
create policy "Auth users can read songs" on public.shared_songs for select to authenticated using (true);
create policy "Auth users can insert songs" on public.shared_songs for insert to authenticated with check (true);
create policy "Auth users can update songs" on public.shared_songs for update to authenticated using (true) with check (true);
create policy "Auth users can delete songs" on public.shared_songs for delete to authenticated using (true);

-- 4. STORAGE BUCKETS (private by default; signed or authenticated URLs)
insert into storage.buckets (id, name, public)
values ('shared-photos', 'shared-photos', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('shared-songs', 'shared-songs', false)
on conflict (id) do nothing;

-- Equal storage policies for authenticated users
create policy "Auth users can view shared photos" on storage.objects
  for select to authenticated using (bucket_id = 'shared-photos');
create policy "Auth users can upload shared photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'shared-photos');
create policy "Auth users can update shared photos" on storage.objects
  for update to authenticated using (bucket_id = 'shared-photos');
create policy "Auth users can delete shared photos" on storage.objects
  for delete to authenticated using (bucket_id = 'shared-photos');

create policy "Auth users can view shared songs" on storage.objects
  for select to authenticated using (bucket_id = 'shared-songs');
create policy "Auth users can upload shared songs" on storage.objects
  for insert to authenticated with check (bucket_id = 'shared-songs');
create policy "Auth users can update shared songs" on storage.objects
  for update to authenticated using (bucket_id = 'shared-songs');
create policy "Auth users can delete shared songs" on storage.objects
  for delete to authenticated using (bucket_id = 'shared-songs');

-- Note:
-- Create one shared account in Supabase Dashboard -> Authentication -> Users
-- (or two separate accounts, one for Jaanu Akka and one for Thambi Dilli),
-- and disable public Sign Ups under Authentication -> Providers -> Email
-- so ONLY the two of you can ever sign in.

-- ============================================================
-- Extended Shared Features (Open When, Future Messages,
-- Promises, Calendar Events, Message Wall, Hidden Hearts, Smile Notes)
-- ============================================================

create table if not exists public.shared_collection_items (
  id uuid primary key default gen_random_uuid(),
  collection text not null check (
    collection in (
      'open_when',
      'future_messages',
      'promises',
      'calendar_events',
      'message_wall',
      'hidden_hearts',
      'smile_notes'
    )
  ),
  title text not null default '',
  body text not null default '',
  category text default '',
  target_date date,
  is_private boolean not null default false,
  added_by text not null check (added_by in ('Jaanu Akka', 'Thambi Dilli')),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.shared_collection_items enable row level security;

create policy "Auth users can read collection items" on public.shared_collection_items for select to authenticated using (true);
create policy "Auth users can insert collection items" on public.shared_collection_items for insert to authenticated with check (true);
create policy "Auth users can update collection items" on public.shared_collection_items for update to authenticated using (true) with check (true);
create policy "Auth users can delete collection items" on public.shared_collection_items for delete to authenticated using (true);
