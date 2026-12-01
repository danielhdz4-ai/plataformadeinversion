-- Caché de mediana €/m²/mes por CP (evita escanear `listings` en cada RPC).
-- Refrescar con `select public.refresh_rent_stats_by_postal();` o job GitHub.

create table if not exists public.rent_stats_by_postal (
  postal_code text primary key check (postal_code ~ '^[0-9]{5}$'),
  rent_per_m2_month numeric not null,
  listings_count int not null,
  source text not null default 'actual',
  refreshed_at timestamptz not null default now()
);

alter table public.rent_stats_by_postal enable row level security;

drop policy if exists rent_stats_read on public.rent_stats_by_postal;
create policy rent_stats_read on public.rent_stats_by_postal
  for select to authenticated, anon using (true);

grant select on public.rent_stats_by_postal to authenticated, service_role, anon;

create or replace function public.refresh_rent_stats_by_postal()
returns bigint
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  n bigint;
begin
  truncate public.rent_stats_by_postal;

  insert into public.rent_stats_by_postal (postal_code, rent_per_m2_month, listings_count, source)
  select
    r.postal_code,
    round(percentile_cont(0.5) within group (order by r.m2_price)::numeric, 2),
    count(*)::int,
    'actual'
  from (
    select
      rr.postal_code,
      rr.price / rr.sqm as m2_price
    from public.listings rr
    where rr.operation = 'rent'
      and rr.status in ('active', 'demo')
      and rr.price between 150 and 15000
      and rr.sqm is not null
      and rr.sqm between 20 and 600
      and rr.price / rr.sqm between 3 and 60
      and rr.postal_code ~ '^[0-9]{5}$'
  ) r
  group by r.postal_code
  having count(*) >= 3;

  get diagnostics n = row_count;
  update public.rent_stats_by_postal set refreshed_at = now();
  return n;
end;
$$;

grant execute on function public.refresh_rent_stats_by_postal() to service_role;

create or replace function public.rent_price_by_postal()
returns table (
  postal_code text,
  rent_per_m2_month numeric,
  listings_count int,
  source text
)
language sql
stable
security definer
set search_path = public, extensions
as $$
  select
    s.postal_code,
    s.rent_per_m2_month,
    s.listings_count,
    s.source
  from public.rent_stats_by_postal s
  union all
  select live.*
  from (
    with rent_rows as (
      select
        r.postal_code,
        r.price / r.sqm as m2_price
      from public.listings r
      where r.operation = 'rent'
        and r.status in ('active', 'demo')
        and r.price between 150 and 15000
        and r.sqm is not null
        and r.sqm between 20 and 600
        and r.price / r.sqm between 3 and 60
        and r.postal_code ~ '^[0-9]{5}$'
    )
    select
      rr.postal_code,
      round(percentile_cont(0.5) within group (order by rr.m2_price)::numeric, 2) as rent_per_m2_month,
      count(*)::int as listings_count,
      'actual'::text as source
    from rent_rows rr
    group by rr.postal_code
    having count(*) >= 3
  ) live
  where not exists (select 1 from public.rent_stats_by_postal s where s.postal_code = live.postal_code)
$$;

grant execute on function public.rent_price_by_postal to authenticated, service_role, anon;