-- Escáner T1: count/paginación del polígono (evita tope 1000 de PostgREST) y estados de scan.

alter table public.scans
  drop constraint if exists scans_status_check;

alter table public.scans
  add column if not exists zone_total int,
  add column if not exists zone_matching_filters int,
  add column if not exists result_total int,
  add column if not exists completion_reason text;

alter table public.scans
  add constraint scans_status_check
  check (status in ('pending', 'running', 'completed', 'completed_empty', 'failed'));

comment on column public.scans.completion_reason is 'Motivo terminal legible (vacío, filtros, aviso suave). No usar error_message en completed*.';

create or replace function public.listings_in_polygon_count(geojson text)
returns bigint
language sql
stable
security definer
set search_path = public, extensions
as $$
  select count(*)::bigint
  from public.listings_in_polygon(geojson) x;
$$;

grant execute on function public.listings_in_polygon_count(text)
  to service_role, authenticated, anon;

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

grant execute on function public.listings_in_polygon_page(text, int, int)
  to service_role, authenticated, anon;