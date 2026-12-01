-- Plus de cortesía para cuentas acordadas (sin Stripe).

create table if not exists public.plus_grants (
  email text primary key check (email = lower(email))
);

alter table public.plus_grants enable row level security;

insert into public.plus_grants (email) values
  ('danielhernandezhv3@gmail.com'),
  ('admin.nuevahabitat@gmail.com')
on conflict do nothing;

create or replace function public.is_plus_grant_email(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.plus_grants where email = lower(p_email));
$$;

-- Suscripción Plus activa para cuentas ya registradas
insert into public.subscriptions (user_id, plan, status, provider)
select u.id, 'plus', 'active', 'complimentary'
from auth.users u
where lower(u.email) in (
  'danielhernandezhv3@gmail.com',
  'admin.nuevahabitat@gmail.com'
)
on conflict (user_id) do update
  set plan = 'plus',
      status = 'active',
      provider = excluded.provider,
      cancel_at_period_end = false,
      updated_at = now();