create index if not exists listings_active_sale_created_at_idx
  on public.listings (created_at desc)
  where status = 'active' and operation = 'sale';