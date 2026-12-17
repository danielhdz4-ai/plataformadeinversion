-- Cache persistente del mapa por bbox: hace instantáneo el Scan en frío
-- (antes Madrid/Valencia tardaban ~6-12 s en la primera llamada tras un deploy).
create table if not exists public.map_zone_cache (
  bbox_key text primary key,
  payload jsonb not null,
  features_count int not null default 0,
  generated_at timestamptz not null default now()
);

alter table public.map_zone_cache enable row level security;

-- Solo service role (admin) lee/escribe; no exponer datos a anon/authenticated.
revoke all on public.map_zone_cache from anon, authenticated;
grant select, insert, update, delete on public.map_zone_cache to service_role;

create index if not exists map_zone_cache_generated_at_idx on public.map_zone_cache (generated_at);
