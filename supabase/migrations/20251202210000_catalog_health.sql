alter table public.listing_analysis
  add column if not exists score_for_ranking int;

create table if not exists public.catalog_health (
  id bigserial primary key,
  checked_at timestamptz not null default now(),
  engine_version text,
  ok boolean not null default false,
  metrics jsonb not null default '{}'::jsonb,
  failures text[] not null default '{}'
);

alter table public.catalog_health enable row level security;
drop policy if exists catalog_health_read on public.catalog_health;
create policy catalog_health_read on public.catalog_health for select to authenticated using (true);
grant select on public.catalog_health to authenticated, service_role;
grant insert on public.catalog_health to service_role;