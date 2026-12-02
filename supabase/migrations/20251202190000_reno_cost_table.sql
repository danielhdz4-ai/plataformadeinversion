-- Rangos orientativos de reforma (F3). Fuentes citadas en docs/ENGINEERING-DECISIONS.md
create table if not exists public.reno_cost_table (
  scope text not null check (scope in ('cosmetic', 'partial', 'integral')),
  region text not null default 'national',
  eur_m2_low numeric not null,
  eur_m2_high numeric not null,
  fixed_eur numeric not null default 18000,
  source text not null,
  source_date date not null default '2024-01-01',
  engine_version text not null default 'v2-shadow-0.2.0',
  primary key (scope, region, engine_version)
);

insert into public.reno_cost_table (scope, region, eur_m2_low, eur_m2_high, fixed_eur, source, source_date)
values
  ('cosmetic', 'national', 80, 180, 12000, 'ITEc/BEDEC orientativo (índices obra residencial)', '2023-06-01'),
  ('partial', 'national', 350, 650, 16000, 'ITEc/BEDEC orientativo (reforma parcial)', '2023-06-01'),
  ('integral', 'national', 750, 1200, 18000, 'ITEc/BEDEC orientativo (reforma integral)', '2023-06-01')
on conflict do nothing;

alter table public.reno_cost_table enable row level security;
drop policy if exists reno_cost_read on public.reno_cost_table;
create policy reno_cost_read on public.reno_cost_table for select to authenticated, anon using (true);
grant select on public.reno_cost_table to authenticated, service_role, anon;