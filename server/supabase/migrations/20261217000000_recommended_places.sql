-- Places picked by Détour (cafés, restaurants, bars, sights), shown with the "recommended only" filter.
-- The weekly OSM collection never touches this column, so a pick survives it.
alter table public.places add column recommended boolean not null default false;
