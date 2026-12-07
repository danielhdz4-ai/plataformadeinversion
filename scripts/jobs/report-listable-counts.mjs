/**
 * Resumen rápido de is_listable tras backfill (CI / ops).
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);

const { count: listable, error: e1 } = await supabase
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("is_listable", true);

const { count: active, error: e2 } = await supabase
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale");

if (e1 || e2) {
  console.error(e1 ?? e2);
  process.exit(1);
}

console.log(
  JSON.stringify({
    sale_active: active ?? 0,
    is_listable_true: listable ?? 0,
    at: new Date().toISOString(),
  })
);

if ((listable ?? 0) === 0) {
  console.error("FAIL: ningún listing is_listable=true");
  process.exit(1);
}
if ((listable ?? 0) < 100) {
  console.warn("WARN: pocos listables; criterio estricto o datos incompletos");
}