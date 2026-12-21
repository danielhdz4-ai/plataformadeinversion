-- Snapshot rápido de KPIs globales (evita RPC catalog_stats lenta en Supabase Free).

create table if not exists public.catalog_stats_snapshot (
  id smallint primary key check (id = 1),
  sale_active_total int not null default 0,
  with_analysis int not null default 0,
  verified_discount int not null default 0,
  new_7d int not null default 0,
  opportunities_qualified int not null default 0,
  municipalities int not null default 0,
  refreshed_at timestamptz not null default now()
);

alter table public.catalog_stats_snapshot enable row level security;

drop policy if exists catalog_stats_snapshot_read on public.catalog_stats_snapshot;
create policy catalog_stats_snapshot_read on public.catalog_stats_snapshot
  for select to anon, authenticated using (true);

grant select on public.catalog_stats_snapshot to anon, authenticated;
grant insert, update, delete on public.catalog_stats_snapshot to service_role;

insert into public.catalog_stats_snapshot (id)
values (1)
on conflict (id) do nothing;

create or replace function public.refresh_catalog_stats_snapshot()
returns void
language plpgsql
security definer
set search_path = public, extensions
set statement_timeout = '120s'
as $$
declare
  v_sale int;
  v_analysis int;
  v_verified int;
  v_new int;
  v_showcase int;
  v_muni int;
begin
  select count(*)::int into v_sale
  from public.listings l
  where l.status = 'active' and l.operation = 'sale';

  select count(*)::int into v_analysis
  from public.listing_analysis a
  inner join public.listings l on l.id = a.listing_id
  where l.status = 'active' and l.operation = 'sale';

  select count(*)::int into v_verified
  from public.listing_analysis a
  inner join public.listings l on l.id = a.listing_id
  where a.discount_verified = true
    and l.status = 'active' and l.operation = 'sale';

  select coalesce(m.showcase_count, 0)::int into v_showcase
  from public.feed_showcase_meta m
  where m.id = 1;

  select count(*)::int into v_new
  from public.feed_showcase f
  where f.verified is true
    and f.scraped_at >= now() - interval '7 days';

  if v_new > v_showcase then
    v_new := v_showcase;
  end if;

  select count(distinct lower(trim(regexp_replace(l.city, '\s+', ' ', 'g'))))::int into v_muni
  from public.listings l
  where l.status = 'active' and l.operation = 'sale'
    and l.city is not null and length(trim(l.city)) > 0;

  insert into public.catalog_stats_snapshot (
    id, sale_active_total, with_analysis, verified_discount, new_7d,
    opportunities_qualified, municipalities, refreshed_at
  )
  values (
    1, v_sale, v_analysis, v_verified, v_new, v_showcase, coalesce(v_muni, 0), now()
  )
  on conflict (id) do update set
    sale_active_total = excluded.sale_active_total,
    with_analysis = excluded.with_analysis,
    verified_discount = excluded.verified_discount,
    new_7d = excluded.new_7d,
    opportunities_qualified = excluded.opportunities_qualified,
    municipalities = excluded.municipalities,
    refreshed_at = excluded.refreshed_at;
end;
$$;

grant execute on function public.refresh_catalog_stats_snapshot() to service_role;