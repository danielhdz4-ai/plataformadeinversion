-- Bajada de precio verificada precalculada en el anuncio (usada por feed, comparador y score v2).
alter table public.listings add column if not exists price_drop_pct numeric;
alter table public.listings add column if not exists price_previous numeric;

-- Índice para el ranking precalculado (feed ordenado por score).
create index if not exists listings_opportunity_rank_idx
  on public.listings (is_opportunity, opportunity_score desc nulls last, price asc)
  where operation = 'sale' and status = 'active';
