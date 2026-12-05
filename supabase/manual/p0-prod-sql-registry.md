# Registro SQL P0 aplicado en producción

**No usar `supabase db push` desde cero** (drift con `profiles` ya existente). Registrar aquí cada bloque aplicado manualmente en SQL Editor o psql.

| Pieza | Archivo | Estado | Aplicado (Europe/Madrid) | Notas |
|-------|---------|--------|---------------------------|-------|
| Polígono geography + GiST | `20251205195000_polygon_scan_timeout.sql` | Aplicado | 2025-12-05 (usuario) | |
| Índice chollos Opción C | `chollos-index-concurrently.sql` (sin CONCURRENTLY) | Aplicado | 2025-12-05 (usuario) | `listings_chollos_status_op_scraped_idx` |
| `rent_basis` + polígono geocode | `20251205210000_scan_rent_basis_geocode_polygon.sql` | Aplicado | 2025-12-05 (usuario) | |
| Índice `listings_chollos_feed_idx` (precio) | `20251205201000` | **No aplicar** | — | Sustituido por Opción C |

## Comprobación rápida

```sql
select indexname from pg_indexes
where tablename = 'listings' and indexname like '%chollos%';

select column_name from information_schema.columns
where table_name = 'scan_results' and column_name = 'rent_basis';
```

## Próxima acción datos

Tras merge P0 en `main`: workflow **Launch gate — ENGINE v2 sync 0.4.2** (IDs prioritarios primero).