#!/usr/bin/env node
/**
 * Aplica subscriptions Plus en Supabase (requiere .env.local).
 * plus_grants se crea con `supabase db push`.
 */
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const EMAILS = ["danielhernandezhv3@gmail.com", "admin.nuevahabitat@gmail.com"];
const admin = createClient(url, key, { auth: { persistSession: false } });

for (const email of EMAILS) {
  const { error: gErr } = await admin.from("plus_grants").upsert({ email: email.toLowerCase() });
  if (gErr) console.warn("plus_grants:", gErr.message);
}

let page = 1;
const byEmail = new Map();
while (page <= 20) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
  if (error) {
    console.warn("listUsers:", error.message);
    break;
  }
  for (const u of data.users) {
    if (u.email) byEmail.set(u.email.toLowerCase(), u.id);
  }
  if (data.users.length < 200) break;
  page += 1;
}

for (const email of EMAILS) {
  const userId = byEmail.get(email);
  if (!userId) {
    console.log("Sin usuario registrado aún:", email);
    continue;
  }
  const { error } = await admin.from("subscriptions").upsert({
    user_id: userId,
    plan: "plus",
    status: "active",
    provider: "complimentary",
    cancel_at_period_end: false,
  });
  console.log(error ? `FAIL ${email}: ${error.message}` : `OK Plus → ${email}`);
}