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

  insert into public.rent_stats_by_postal (postal_code, rent_per_m2_month, listings_count, source, refreshed_at)
  select
    r.postal_code,
    round(percentile_cont(0.5) within group (order by r.m2_price)::numeric, 2),
    count(*)::int,
    'actual',
    now()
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
  return n;
end;
$$;