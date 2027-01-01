-- Exhibitions and concerts collected every day from Linked Events (City of Helsinki), next to our own events.
alter table public.events
  add column external_id text unique,
  add column venue_id text,
  add column url text not null default '' check (char_length(url) <= 500),
  -- {"fi": {"title": "...", "description": "..."}, "sv": ..., "en": ...}
  add column texts jsonb not null default '{}';
-- Two galleries may open a show with the same title at the same hour: only our seeds are keyed by title.
alter table public.events drop constraint events_title_starts_at_key;
create unique index events_seed_key on public.events (title, starts_at) where external_id is null;
