-- B2: procedencia del score/descuento en listings (sombra v2 vs legacy).
-- Reversible: alter table public.listings drop column if exists opportunity_engine_version,
--   opportunity_discount_verified, opportunity_needs_review, opportunity_data_confidence;

alter table public.listings
  add column if not exists opportunity_engine_version text,
  add column if not exists opportunity_discount_verified boolean not null default false,
  add column if not exists opportunity_needs_review boolean not null default false,
  add column if not exists opportunity_data_confidence text;

comment on column public.listings.opportunity_engine_version is
  'Quién escribió opportunity_score/discount: legacy-v1 o v2-shadow-x.y.z';

create index if not exists listings_opportunity_engine_version_idx
  on public.listings (opportunity_engine_version)
  where opportunity_engine_version is not null;