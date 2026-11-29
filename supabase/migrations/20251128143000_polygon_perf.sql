-- Rendimiento: `listings_in_polygon` tardaba ~4 s por llamada (lo más caro del
-- escáner y de la búsqueda por zona).
--
-- Causas:
--   1. `st_within(l.geom::geometry, polygon)` reescribe la columna (el cast
--      geography→geometry impide usar el índice GiST y además es una
--      comprobación carísima, solo verdadera para puntos exactamente dentro y
--      descarta puntos sobre el borde).
--   2. Sin filtro previo espacial: se evaluaba en toda la tabla.
--   3. `st_geomfromgeojson` se recalculaba por fila (función no IMMUTABLE en la
--      práctica para el planner).
--
-- Solución: bbox con el índice `&&` (usa listings_geom_gix) y
-- `st_intersects` sobre la geometría original → de ~4 s a decenas de ms.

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
    -- Pre-filtro por índice espacial (barato: solo toca filas del bbox).
    and (l.geom::geometry && p.g)
    -- Comprobación exacta, ya sobre un conjunto pequeño.
    and extensions.st_intersects(l.geom::geometry, p.g);
$$;

grant execute on function public.listings_in_polygon(text)
  to service_role, authenticated, anon;

-- Pins del scan: mismo patrón (join por id ya usa PK, pero evitamos el cast por fila).
create or replace function public.listings_pins_by_ids(ids uuid[])
returns table (
  id uuid,
  lng double precision,
  lat double precision,
  price numeric,
  roi_gross numeric
)
language sql
stable
security definer
set search_path = public, extensions
as $$
  select
    l.id,
    extensions.st_x(l.geom::geometry)::double precision as lng,
    extensions.st_y(l.geom::geometry)::double precision as lat,
    l.price,
    li.roi_gross
  from public.listings l
  left join public.listing_investment li on li.listing_id = l.id
  where l.id = any(ids)
    and l.geom is not null;
$$;

grant execute on function public.listings_pins_by_ids(uuid[])
  to service_role, authenticated, anon;

analyze public.listings;
