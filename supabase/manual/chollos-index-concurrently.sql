-- Índice Chollos: (status, operation, scraped_at desc), sin predicado de precio.
--
-- ⚠️ El SQL Editor de Supabase ejecuta en TRANSACCIÓN → error 25001 con CONCURRENTLY.
-- Opción A (recomendada en prod): psql con autocommit — UNA sentencia por ejecución:
--
--   psql "$DATABASE_URL" -c 'drop index concurrently if exists public.listings_chollos_feed_idx;'
--   psql "$DATABASE_URL" -c 'create index concurrently if not exists listings_chollos_status_op_scraped_idx on public.listings (status, operation, scraped_at desc) where status = ''active'' and operation = ''sale'';'
--   psql "$DATABASE_URL" -c 'analyze public.listings;'
--
-- Opción B (SQL Editor): pegar y ejecutar SOLO UNA línea cada vez (Run separado).
--   1) drop index concurrently if exists public.listings_chollos_feed_idx;
--   2) create index concurrently if not exists listings_chollos_status_op_scraped_idx ...
--   3) analyze public.listings;
-- Si el editor sigue fallando en (1) o (2), usar Opción C.
--
-- Opción C (SQL Editor, bloqueo breve en listings): sin CONCURRENTLY — todo en un run:

drop index if exists public.listings_chollos_feed_idx;

create index if not exists listings_chollos_status_op_scraped_idx
  on public.listings (status, operation, scraped_at desc)
  where status = 'active' and operation = 'sale';

analyze public.listings;