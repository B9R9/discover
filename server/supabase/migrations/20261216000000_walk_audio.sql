-- Audio walks (spec balades-audio, first version): clips of 3 to 30 s recorded by a walk's author at a spot of it,
-- with a text the author writes (no automatic transcription). Read through short-lived signed URLs only.
create table public.walk_audio_clips (
  id uuid primary key default gen_random_uuid(),
  walk_id uuid not null references public.walks (id) on delete cascade,
  author uuid not null references auth.users (id) on delete cascade,
  longitude double precision not null check (longitude between -180 and 180),
  latitude double precision not null check (latitude between -90 and 90),
  accuracy_m integer not null check (accuracy_m between 0 and 1000),
  kind text not null check (kind in ('description', 'safety')),
  safety_tags text[] not null default '{}',
  duration_ms integer not null check (duration_ms between 3000 and 30000),
  transcript text not null check (char_length(transcript) between 1 and 1000),
  path text not null,
  -- False until the app says the file is in Storage: a clip without its file is never listed.
  uploaded boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index walk_audio_clips_walk on public.walk_audio_clips (walk_id);

create table public.walk_audio_reports (
  clip_id uuid not null references public.walk_audio_clips (id) on delete cascade,
  reporter uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (clip_id, reporter)
);

alter table public.walk_audio_clips enable row level security;
alter table public.walk_audio_reports enable row level security;

do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public) values ('walk-audio', 'walk-audio', false)
    on conflict (id) do nothing;
  end if;
end $$;
