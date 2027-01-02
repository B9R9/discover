-- Images and photographer credits for collected and editorial events.
alter table public.events
  add column if not exists image_url text not null default '' check (char_length(image_url) <= 500),
  add column if not exists image_credit text not null default '' check (char_length(image_credit) <= 160);
