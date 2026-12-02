-- ENGINE v2: análisis persistido (sombra). Una fila activa por listing + engine_version.
create table if not exists public.listing_analysis (
  listing_id uuid not null references public.listings(id) on delete cascade,
  engine_version text not null,
  inputs_hash text not null,
  computed_at timestamptz not null default now(),
  valuation_low numeric,
  valuation_mid numeric,
  valuation_high numeric,
  valuation_method text,
  valuation_n_comps int default 0,
  valuation_dispersion numeric,
  valuation_confidence text,
  discount_mid_pct numeric,
  discount_conservative_pct numeric,
  discount_verified boolean default false,
  rent_low numeric,
  rent_mid numeric,
  rent_high numeric,
  rent_basis text,
  rent_n_comps int default 0,
  rent_confidence text,
  reno_scope text,
  reno_low numeric,
  reno_mid numeric,
  reno_high numeric,
  reno_basis text,
  reno_confidence text,
  total_cost numeric,
  roi_gross_pct numeric,
  roi_net_pct numeric,
  roi_gross_low numeric,
  roi_gross_high numeric,
  roi_net_low numeric,
  roi_net_high numeric,
  cash_on_cash_pct numeric,
  score int,
  score_adjusted int,
  score_breakdown jsonb,
  data_confidence text,
  flags text[] default '{}',
  needs_review boolean default false,
  primary key (listing_id, engine_version)
);

create index if not exists listing_analysis_score_idx
  on public.listing_analysis (score_adjusted desc nulls last)
  where needs_review = false;

create index if not exists listing_analysis_version_idx
  on public.listing_analysis (engine_version, computed_at desc);

alter table public.listing_analysis enable row level security;

drop policy if exists listing_analysis_read on public.listing_analysis;
create policy listing_analysis_read on public.listing_analysis
  for select to authenticated
  using (true);

comment on table public.listing_analysis is 'Motor ENGINE v2 (sombra). No sustituye opportunity_* hasta activar flag.';