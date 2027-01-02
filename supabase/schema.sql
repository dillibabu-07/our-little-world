-- ============================================================
-- Our Little World 💗 — Idempotent, Non-Destructive Supabase Schema
-- Safe to run on an empty OR existing project. Never deletes data.
-- All browser reads/writes go through the PIN-authenticated server
-- API (/api/store/*) using SUPABASE_SERVICE_ROLE_KEY.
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

-- 4. SHARED COLLECTIONS (Pin to Wall / Message Wall, Open When, Future Messages,
--    Time Capsule, Promises, Calendar Events, Hidden Hearts, Smile Notes)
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

-- Helpful index for fast Pin to Wall / collection queries
create index if not exists idx_shared_collection_items_col_created
  on public.shared_collection_items (collection, created_at desc);

-- Enable Row Level Security (RLS) on every table.
-- Direct anonymous browser access is BLOCKED by default.
-- Only the PIN-authenticated backend server (SUPABASE_SERVICE_ROLE_KEY) accesses data.
alter table public.shared_photos enable row level security;
alter table public.shared_memories enable row level security;
alter table public.shared_songs enable row level security;
alter table public.shared_collection_items enable row level security;

-- Private storage buckets (accessed via signed upload/read URLs from server API)
insert into storage.buckets (id, name, public)
values ('shared-photos', 'shared-photos', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('shared-songs', 'shared-songs', false)
on conflict (id) do nothing;

-- Optional defensive cleanup of any old policies if you ran an earlier schema version:
-- Notice we leave RLS ON with no public/anon policies so anon keys cannot read/write directly.
drop policy if exists "Auth users can read photos" on public.shared_photos;
drop policy if exists "Auth users can insert photos" on public.shared_photos;
drop policy if exists "Auth users can update photos" on public.shared_photos;
drop policy if exists "Auth users can delete photos" on public.shared_photos;

drop policy if exists "Auth users can read memories" on public.shared_memories;
drop policy if exists "Auth users can insert memories" on public.shared_memories;
drop policy if exists "Auth users can update memories" on public.shared_memories;
drop policy if exists "Auth users can delete memories" on public.shared_memories;

drop policy if exists "Auth users can read songs" on public.shared_songs;
drop policy if exists "Auth users can insert songs" on public.shared_songs;
drop policy if exists "Auth users can update songs" on public.shared_songs;
drop policy if exists "Auth users can delete songs" on public.shared_songs;

drop policy if exists "Auth users can read collection items" on public.shared_collection_items;
drop policy if exists "Auth users can insert collection items" on public.shared_collection_items;
drop policy if exists "Auth users can update collection items" on public.shared_collection_items;
drop policy if exists "Auth users can delete collection items" on public.shared_collection_items;

-- Notify PostgREST to reload its schema cache immediately
notify pgrst, 'reload schema';
