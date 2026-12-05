-- Escáner: inventario por polígono <5 s (Madrid ~2 km) sin depender solo de statement_timeout.
--
-- Problema: `l.geom::geometry && p.g` impide usar el GiST sobre geography(geom).
-- Solución: polígono en geography + `geom && g` + ST_Intersects(geom, g) sin cast por fila.

create index if not exists listings_geom_gix
  on public.listings using gist (geom);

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

-- COUNT global del polígono: evitar en app (doble escaneo). Se deja por compatibilidad pero acotado.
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
    and l.operation = 'sale'
    and l.status in ('active', 'demo')
    and coalesce(l.property_kind, '') not in (
      'garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno'
    )
    and l.geom && p.g
    and extensions.st_intersects(l.geom, p.g);
$$;

grant execute on function public.listings_in_polygon(text)
  to service_role, authenticated, anon;
grant execute on function public.listings_in_polygon_page(text, int, int)
  to service_role, authenticated, anon;
grant execute on function public.listings_in_polygon_count(text)
  to service_role, authenticated, anon;

analyze public.listings;