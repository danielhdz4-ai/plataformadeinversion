-- Chollos: índice parcial para feed económico (evita seq scan + sort en 9–12 s).
create index if not exists listings_chollos_feed_idx
  on public.listings (scraped_at desc, price asc)
  where status = 'active'
    and operation = 'sale'
    and source_portal <> 'demo'
    and price >= 15000
    and price <= 150000;

-- Polígono escáner: excluir geocodificación aproximada (centro ciudad / CP).
create or replace function public.listings_in_polygon(geojson text)
returns table (id uuid)
language sql
stable
security definer
set search_path = public, extensions
as $$
  with p as (
    select extensions.st_setsrid(extensions.st_geomfromgeojson(geojson), 4326)::geography as g
  )
  select l.id
  from public.listings l
  cross join p
  where l.geom is not null
    and coalesce(l.geocode_quality, 4) < 5
    and l.operation = 'sale'
    and l.status in ('active', 'demo')
    and coalesce(l.property_kind, '') not in (
      'garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno'
    )
    and l.geom && p.g
    and extensions.st_intersects(l.geom, p.g);
$$;

create or replace function public.listings_in_polygon_page(
  geojson text,
  page_limit int default 500,
  page_offset int default 0
)
returns table (id uuid)
language sql
stable
security definer
set search_path = public, extensions
as $$
  with p as (
    select extensions.st_setsrid(extensions.st_geomfromgeojson(geojson), 4326)::geography as g
  )
  select l.id
  from public.listings l
  cross join p
  where l.geom is not null
    and coalesce(l.geocode_quality, 4) < 5
    and l.operation = 'sale'
    and l.status in ('active', 'demo')
    and coalesce(l.property_kind, '') not in (
      'garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno'
    )
    and l.geom && p.g
    and extensions.st_intersects(l.geom, p.g)
  order by l.id
  limit greatest(1, least(page_limit, 2000))
  offset greatest(0, page_offset);
$$;

create or replace function public.listings_in_polygon_count(geojson text)
returns bigint
language sql
stable
security definer
set search_path = public, extensions
as $$
  with p as (
    select extensions.st_setsrid(extensions.st_geomfromgeojson(geojson), 4326)::geography as g
  )
  select count(*)::bigint
  from public.listings l
  cross join p
  where l.geom is not null
    and coalesce(l.geocode_quality, 4) < 5
    and l.operation = 'sale'
    and l.status in ('active', 'demo')
    and coalesce(l.property_kind, '') not in (
      'garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno'
    )
    and l.geom && p.g
    and extensions.st_intersects(l.geom, p.g);
$$;

analyze public.listings;