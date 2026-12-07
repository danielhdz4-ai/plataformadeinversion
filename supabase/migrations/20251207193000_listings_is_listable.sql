-- Escaparate: solo inmuebles con métricas completas (PROMPT 20 / oleada 2).
alter table public.listings
  add column if not exists is_listable boolean not null default false;

alter table public.listings
  add column if not exists listable_reason text;

comment on column public.listings.is_listable is
  'True si el inmueble puede mostrarse en escaparate con ROI, renta, valoración, score y descuento numéricos.';
comment on column public.listings.listable_reason is
  'Códigos separados por coma cuando is_listable=false (price, sqm, rent, roi, score, valuation, discount, …).';

create index if not exists listings_active_listable_score_idx
  on public.listings (opportunity_score desc nulls last, id desc)
  where status = 'active'
    and operation = 'sale'
    and is_listable = true;