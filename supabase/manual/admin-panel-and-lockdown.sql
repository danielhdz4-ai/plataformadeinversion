-- Copiar bloques al Supabase SQL Editor según lo pendiente en prod.
-- El agente debe seguir pegando estos bloques en el chat al cerrar tareas relacionadas.

-- ─── 1) Admin: admin.radarinversion@gmail.com (rol + Plus sin cobro) ───
insert into public.admin_emails (email)
values ('admin.radarinversion@gmail.com')
on conflict do nothing;

update auth.users
set email_confirmed_at = email_confirmed_at
where email_confirmed_at is not null
  and lower(email) = 'admin.radarinversion@gmail.com';

-- ─── 2) Mapa: cerrar map_listings_in_bbox para anon (legacy 5 args) ───
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'map_listings_in_bbox'
  loop
    execute format(
      'revoke all on function %s from public, anon, authenticated',
      r.sig
    );
  end loop;
end $$;

drop function if exists public.map_listings_in_bbox(
  double precision,
  double precision,
  double precision,
  double precision,
  integer
);

grant execute on function public.map_listings_in_bbox(
  double precision,
  double precision,
  double precision,
  double precision,
  integer,
  text
) to service_role;

-- Comprobación (debe quedar una sola firma, 6 args):
-- select p.oid::regprocedure from pg_proc p
-- join pg_namespace n on n.oid = p.pronamespace
-- where n.nspname = 'public' and p.proname = 'map_listings_in_bbox';

-- ─── 3) Consola Clientes: snapshot Auth (si listUsers falla) ───
-- Ver supabase/migrations/20261226120000_admin_auth_users_snapshot.sql

-- ─── 4) Vitrina hero/chollos (refresco manual) ───
-- select public.refresh_feed_showcase();