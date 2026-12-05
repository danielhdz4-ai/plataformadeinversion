create table if not exists public.landing_events (
  id bigserial primary key,
  name text not null,
  path text,
  props jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists landing_events_name_created_idx
  on public.landing_events (name, created_at desc);

alter table public.landing_events enable row level security;

create policy "landing_events_insert_anon"
  on public.landing_events for insert to anon, authenticated
  with check (true);

create policy "landing_events_no_public_read"
  on public.landing_events for select to service_role
  using (true);

comment on table public.landing_events is 'Eventos de embudo landings SEO (PROMPT 17).';