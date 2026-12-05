-- Comparables de alquiler: solo anuncios vistos en scrape reciente (evita enlaces muertos).
-- Archivo de alquileres no reconfirmados tras pasada por ciudad (pisos.com).

drop function if exists public.rent_comparables_near(uuid, double precision, int);

create or replace function public.rent_comparables_near(
  p_listing_id uuid,
  max_m double precision default 800,
  lim int default 12,
  fresh_days int default 7
)
returns table (
  id uuid,
  title text,
  price numeric,
  sqm numeric,
  bedrooms int,
  distance_m double precision
)
language sql
stable
as $$
  with origin as (
    select l.geom, l.bedrooms as origin_bedrooms, coalesce(l.geocode_quality, 4) as origin_quality
    from public.listings l
    where l.id = p_listing_id
      and l.geom is not null
  ),
  fresh_cutoff as (
    select now() - make_interval(days => greatest(1, least(coalesce(fresh_days, 7), 30))) as ts
  ),
  candidates as (
    select
      r.id,
      r.title,
      r.price,
      r.sqm,
      r.bedrooms,
      st_distance(o.geom::geography, r.geom::geography) as distance_m,
      abs(coalesce(r.bedrooms, 2) - coalesce(o.origin_bedrooms, 2)) as bed_gap
    from origin o
    cross join fresh_cutoff fc
    join public.listings r
      on r.operation = 'rent'
     and r.status in ('active', 'demo')
     and r.geom is not null
     and r.id <> p_listing_id
     and r.price >= 150
     and r.price <= 15000
     and coalesce(r.last_seen_at, r.scraped_at) >= fc.ts
     and st_dwithin(o.geom::geography, r.geom::geography, max_m)
     and (
       r.geocode_quality is null
       or r.geocode_quality <= 4
       or o.origin_quality >= 5
     )
  )
  select c.id, c.title, c.price, c.sqm, c.bedrooms, c.distance_m
  from candidates c
  order by
    (c.bed_gap >= 2) asc,
    c.bed_gap asc,
    c.distance_m asc
  limit lim;
$$;

grant execute on function public.rent_comparables_near(uuid, double precision, int, int) to authenticated, service_role, anon;

create or replace function public.archive_stale_rent_in_bbox(
  p_min_lng double precision,
  p_min_lat double precision,
  p_max_lng double precision,
  p_max_lat double precision,
  p_ingest_started_at timestamptz,
  p_portal text default 'pisos_com'
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  update public.listings l
  set status = 'archived'
  where l.operation = 'rent'
    and l.status = 'active'
    and l.source_portal = p_portal
    and l.geom is not null
    and coalesce(l.last_seen_at, l.scraped_at) is not null
    and coalesce(l.last_seen_at, l.scraped_at) < p_ingest_started_at
    and st_intersects(
      l.geom::geometry,
      st_makeenvelope(p_min_lng, p_min_lat, p_max_lng, p_max_lat, 4326)
    );
  get diagnostics n = row_count;
  return n;
end;
$$;

grant execute on function public.archive_stale_rent_in_bbox(double precision, double precision, double precision, double precision, timestamptz, text) to service_role;