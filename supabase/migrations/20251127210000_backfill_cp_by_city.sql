-- Backfill de postal_code por municipio (anuncios sin CP).
--
-- Idea: para cada municipio, calcular el CP «central» a partir de los anuncios
-- del mismo municipio que SÍ tienen CP (moda), y asignarlo a los que no lo tienen.
-- Así el mapa nacional deja de tener inventario huérfano y el feed puede filtrar por CP.
--
-- Ejecutar en Supabase → SQL Editor (idempotente: solo toca filas con postal_code nulo).

create index if not exists listings_city_norm_idx
  on public.listings (lower(city))
  where status in ('active', 'demo') and operation = 'sale';

create or replace function public.backfill_postal_code_by_city(
  p_min_confidence int default 3
)
returns table (ciudad text, cp_asignado text, filas int)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with con_cp as (
    select lower(trim(city)) as city_key,
           trim(postal_code) as cp,
           count(*) as n
    from public.listings
    where status = 'active'
      and operation = 'sale'
      and postal_code ~ '^\d{5}$'
      and city is not null
    group by 1, 2
  ),
  top_cp as (
    select distinct on (city_key) city_key, cp, n
    from con_cp
    order by city_key, n desc
  ),
  objetivo as (
    select lower(trim(l.city)) as city_key, count(*) as filas
    from public.listings l
    where l.status = 'active'
      and l.operation = 'sale'
      and (l.postal_code is null or trim(l.postal_code) = '')
      and l.city is not null
    group by 1
  ),
  upd as (
    update public.listings l
    set postal_code = t.cp
    from top_cp t
    join objetivo o on o.city_key = t.city_key
    where lower(trim(l.city)) = t.city_key
      and l.status = 'active'
      and l.operation = 'sale'
      and (l.postal_code is null or trim(l.postal_code) = '')
      and o.filas >= p_min_confidence
      and t.n >= 1
    returning lower(trim(l.city)) as city_key
  )
  select t.city_key as ciudad, t.cp as cp_asignado, count(u.city_key)::int as filas
  from upd u
  join top_cp t on t.city_key = u.city_key
  group by 1, 2
  order by 3 desc;
end;
$$;

comment on function public.backfill_postal_code_by_city(int) is
  'Asigna postal_code por moda municipal a anuncios sin CP (ventas activas).';

grant execute on function public.backfill_postal_code_by_city(int) to service_role;
