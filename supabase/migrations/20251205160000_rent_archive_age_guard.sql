-- No archivar alquileres por una pasada parcial de ciudad: solo si llevan días sin reconfirmar.

create or replace function public.archive_stale_rent_in_bbox(
  p_min_lng double precision,
  p_min_lat double precision,
  p_max_lng double precision,
  p_max_lat double precision,
  p_ingest_started_at timestamptz,
  p_portal text default 'pisos_com',
  p_min_stale_days int default 21
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
  stale_cutoff timestamptz;
begin
  stale_cutoff :=
    now() - make_interval(days => greatest(7, least(coalesce(p_min_stale_days, 21), 90)));
  update public.listings l
  set status = 'archived'
  where l.operation = 'rent'
    and l.status = 'active'
    and l.source_portal = p_portal
    and l.geom is not null
    and coalesce(l.last_seen_at, l.scraped_at) is not null
    and coalesce(l.last_seen_at, l.scraped_at) < p_ingest_started_at
    and coalesce(l.last_seen_at, l.scraped_at) < stale_cutoff
    and st_intersects(
      l.geom::geometry,
      st_makeenvelope(p_min_lng, p_min_lat, p_max_lng, p_max_lat, 4326)
    );
  get diagnostics n = row_count;
  return n;
end;
$$;