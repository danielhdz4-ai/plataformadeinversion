-- Higiene del feed público (29/11/2026)
-- 1) Los anuncios sintéticos (demo/seed) dejan de ser oportunidades y pasan a
--    status='discarded' en lugar de borrarse: conservan historia pero
--    desaparecen de todos los RPC (que ya filtran status='active').
-- 2) Una oportunidad sin CP o sin m² no se puede valorar contra notariado:
--    se le retira la etiqueta y el descuento para no ensuciar el feed.
-- 3) Índice para el feed (operación + frescura) y para el job de sync.

update public.listings
   set is_opportunity = false,
       opportunity_score = null,
       opportunity_discount_pct = null,
       opportunity_valuation_mid = null,
       opportunity_computed_at = null
 where is_synthetic = true
    or source_portal = 'demo'
    or status = 'demo';

update public.listings
   set status = 'discarded'
 where (is_synthetic = true or source_portal = 'demo' or status = 'demo')
   and status <> 'discarded';

update public.listings
   set is_opportunity = false,
       opportunity_discount_pct = null
 where is_opportunity = true
   and (postal_code is null or sqm is null);

create index if not exists listings_active_operation_idx
  on public.listings (operation, scraped_at desc)
  where status = 'active';

create index if not exists listings_opp_sale_idx
  on public.listings (scraped_at desc)
  where is_opportunity = true and operation = 'sale' and status = 'active';
