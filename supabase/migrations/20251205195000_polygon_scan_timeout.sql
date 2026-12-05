-- Escáner: evitar timeout en inventario de zona (Madrid/Valencia…).
-- 1) COUNT(*) sobre todo el polígono duplica trabajo; el cliente pagina sin count.
-- 2) statement_timeout local más alto solo en RPC de polígono.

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
set statement_timeout = '55s'
as $$
  with p as (
    select extensions.st_setsrid(extensions.st_geomfromgeojson(geojson), 4326)::geometry as g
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
    and (l.geom::geometry && p.g)
    and extensions.st_intersects(l.geom::geometry, p.g)
  order by l.id
  limit greatest(1, least(page_limit, 2000))
  offset greatest(0, page_offset);
$$;

create index if not exists listings_geom_gix
  on public.listings using gist (geom);

analyze public.listings;