-- A trip shared with friends is a walk in pieces (cut around private zones on the phone) with the places it went
-- through. Without its route it is only places: no pieces, distance 0. A drawn walk keeps pieces null, no stops.
alter table public.walks add column pieces jsonb;
alter table public.walks add column stops jsonb not null default '[]'::jsonb;
alter table public.walks drop constraint walks_distance_m_check;
alter table public.walks add constraint walks_distance_m_check check (distance_m between 0 and 200000);
alter table public.walks drop constraint walks_duration_s_check;
alter table public.walks add constraint walks_duration_s_check check (duration_s >= 0);
