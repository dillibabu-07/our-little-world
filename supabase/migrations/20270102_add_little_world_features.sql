-- ============================================================================
-- Our Little World 💗 — 15-Feature Expansion Migration
-- File: supabase/migrations/20270102_add_little_world_features.sql
--
-- SAFE & IDEMPOTENT:
--   - Does NOT drop, truncate, or delete any existing tables or rows.
--   - Reuses existing shared_photos, shared_memories, shared_songs, and
--     shared_collection_items tables.
--   - Keeps RLS enabled with no anon/public policies (server API only).
--
-- Run this inside Supabase Dashboard -> SQL Editor for project:
--   https://spywzemkvghbiskoelht.supabase.co
-- ============================================================================

-- 1. Extend shared_collection_items CHECK constraint to support all new features
alter table public.shared_collection_items
  drop constraint if exists shared_collection_items_collection_check;

alter table public.shared_collection_items
  add constraint shared_collection_items_collection_check check (
    collection in (
      -- Existing collections
      'open_when',
      'future_messages',
      'promises',
      'calendar_events',
      'message_wall',
      'hidden_hearts',
      'smile_notes',
      -- New 15-feature expansion collections
      'daily_connection',
      'mood_garden',
      'bucket_list',
      'photo_of_the_day',
      'arcade_scores',
      'date_night',
      'memory_map',
      'appreciation_jar',
      'story_chapters',
      'radio_playlists',
      'scrapbook_projects',
      'favourites'
    )
  );

-- 2. Add optional columns to shared_songs for Secret Radio (non-destructive)
alter table public.shared_songs
  add column if not exists description text not null default '',
  add column if not exists dedicated_to text not null default '',
  add column if not exists is_favourite boolean not null default false,
  add column if not exists playlist_id text;

-- 3. Voice Messages Corner metadata table
create table if not exists public.voice_messages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  storage_path text not null,
  mime_type text not null default 'audio/webm',
  duration_sec integer not null default 0,
  added_by text not null check (added_by in ('Jaanu Akka', 'Thambi Dilli')),
  created_at timestamptz not null default now()
);

create index if not exists idx_voice_messages_created
  on public.voice_messages (created_at desc);

alter table public.voice_messages enable row level security;

-- 4. Shared Presence ("Akka is here 💗" / "Thambi is here 💗")
create table if not exists public.shared_presence (
  person text primary key check (person in ('Jaanu Akka', 'Thambi Dilli')),
  status_note text not null default '',
  last_seen_at timestamptz not null default now()
);

alter table public.shared_presence enable row level security;

-- 5. Private Storage bucket for voice messages
insert into storage.buckets (id, name, public)
values ('shared-voices', 'shared-voices', false)
on conflict (id) do nothing;

-- Reload PostgREST schema cache so new tables/columns are immediately available
notify pgrst, 'reload schema';
