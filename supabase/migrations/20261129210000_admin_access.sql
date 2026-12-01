-- Acceso de administración: las cuentas listadas en public.admin_emails reciben
-- rol admin (app_metadata) y plan Plus sin coste en cuanto su correo queda
-- verificado (enlace de confirmación o acceso con Google).
-- Requiere la migración 20261129200000_subscriptions.sql.

create table if not exists public.admin_emails (
  email text primary key check (email = lower(email))
);

alter table public.admin_emails enable row level security;
-- Sin políticas: solo service_role y funciones security definer leen la tabla.

insert into public.admin_emails (email) values ('admin.radarinversion@gmail.com')
on conflict do nothing;

create or replace function public.is_admin_email(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_emails where email = lower(p_email));
$$;

-- Antes de guardar: marca el rol admin si el correo está verificado.
create or replace function public.grant_admin_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null and public.is_admin_email(new.email) then
    new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb;
  end if;
  return new;
end;
$$;

drop trigger if exists auth_users_grant_admin_role on auth.users;
create trigger auth_users_grant_admin_role
  before insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.grant_admin_role();

-- Después de guardar: plan Plus activo para administradores.
create or replace function public.grant_admin_subscription()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null and public.is_admin_email(new.email) then
    insert into public.subscriptions (user_id, plan, status, provider)
    values (new.id, 'plus', 'active', 'admin')
    on conflict (user_id) do update
      set plan = 'plus', status = 'active', provider = 'admin', cancel_at_period_end = false;
  end if;
  return new;
end;
$$;

drop trigger if exists auth_users_grant_admin_subscription on auth.users;
create trigger auth_users_grant_admin_subscription
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.grant_admin_subscription();

-- Si la cuenta ya existe y está verificada, se aplica ahora mismo.
update auth.users
set email_confirmed_at = email_confirmed_at
where email_confirmed_at is not null
  and public.is_admin_email(email);
