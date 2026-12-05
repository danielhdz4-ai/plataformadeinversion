-- Ejecutar fuera de transacción (SQL Editor, una sentencia).
-- Sustituye índice con predicado de precio si existía listings_chollos_feed_idx.

drop index concurrently if exists public.listings_chollos_feed_idx;

create index concurrently if not exists listings_chollos_status_op_scraped_idx
  on public.listings (status, operation, scraped_at desc)
  where status = 'active' and operation = 'sale';

analyze public.listings;