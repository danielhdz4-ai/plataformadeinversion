alter table public.scan_results
  add column if not exists rent_basis text;

comment on column public.scan_results.rent_basis is 'comps | serpavi | heuristic — base de renta usada al rankear.';

-- geocode null = aproximado (excluir del polígono).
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
    and l.geocode_quality is not null
    and l.geocode_quality < 5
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
    and l.geocode_quality is not null
    and l.geocode_quality < 5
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
    and l.geocode_quality is not null
    and l.geocode_quality < 5
    and l.operation = 'sale'
    and l.status in ('active', 'demo')
    and coalesce(l.property_kind, '') not in (
      'garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno'
    )
    and l.geom && p.g
    and extensions.st_intersects(l.geom, p.g);
$$;