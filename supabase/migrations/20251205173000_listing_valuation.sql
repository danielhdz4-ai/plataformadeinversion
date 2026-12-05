-- Valuation v2 (sombra): detalle por inmueble + auditoría legacy vs v2
-- Rollback: drop table valuation_audit; drop table listing_valuation;

create table if not exists public.listing_valuation (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  engine_version text not null,
  method text not null check (method in ('comps', 'hedonic', 'cp_stat', 'none')),
  n_comps int,
  radius_m int,
  dispersion numeric,
  val_p10 numeric,
  val_p25 numeric,
  val_mid numeric,
  val_p75 numeric,
  val_p90 numeric,
  confidence char(1) check (confidence in ('A', 'B', 'C')),
  asking_to_close_factor numeric,
  size_beta numeric,
  discount_conservative_pct numeric,
  discount_verified boolean not null default false,
  flags text[] not null default '{}',
  null_reason text,
  inputs_hash text not null,
  computed_at timestamptz not null default now()
);

create index if not exists listing_valuation_method_idx on public.listing_valuation (method, computed_at desc);
create index if not exists listing_valuation_verified_idx
  on public.listing_valuation (discount_verified desc)
  where val_mid is not null;

create table if not exists public.valuation_audit (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  kind text not null,
  ppm_ask numeric,
  ppm_val numeric,
  ratio numeric,
  flag text,
  created_at timestamptz not null default now()
);

create index if not exists valuation_audit_run_idx on public.valuation_audit (run_id, created_at desc);

alter table public.listing_valuation enable row level security;
alter table public.valuation_audit enable row level security;

drop policy if exists listing_valuation_read on public.listing_valuation;
create policy listing_valuation_read on public.listing_valuation for select to authenticated using (true);

drop policy if exists valuation_audit_service on public.valuation_audit;
create policy valuation_audit_service on public.valuation_audit for all to service_role using (true) with check (true);

comment on table public.listing_valuation is 'Motor valoración v2 (sombra). No sustituye opportunity_* hasta ENGINE_V2_ACTIVE.';
comment on table public.valuation_audit is 'Comparativa legacy vs v2 y reglas data-realism.';