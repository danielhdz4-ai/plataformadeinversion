-- ITP por comunidad autónoma: añadir Ceuta y Melilla a tax_rules (17 CCAA + 2 ciudades autónomas).
insert into public.tax_rules (ccaa, itp_pct, ajd_pct)
values
  ('Ceuta', 4, 1),
  ('Melilla', 4, 1)
on conflict (ccaa) do update set itp_pct = excluded.itp_pct;
