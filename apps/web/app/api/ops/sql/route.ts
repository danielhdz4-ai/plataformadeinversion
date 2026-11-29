import { isCronAuthorized } from "@/lib/ops/authorize-cron";
import { getDbClient } from "@/lib/supabase/request-client";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Aplica SQL de mantenimiento en producción sin token de Supabase.
 * Protegido con el mismo secreto que los crons (CRON_SECRET).
 * Ejecuta cada sentencia por separado contra `public.exec_sql_maintenance`.
 */
const ALLOWED_PREFIXES = [
  "update ",
  "insert ",
  "delete ",
  "create ",
  "alter ",
  "drop index",
  "drop function",
  "grant ",
  "revoke ",
];

export async function POST(req: NextRequest) {
  if (!isCronAuthorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let sql = "";
  try {
    const body = (await req.json()) as { sql?: unknown };
    sql = typeof body.sql === "string" ? body.sql : "";
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  if (!sql.trim()) return NextResponse.json({ error: "empty_sql" }, { status: 400 });
  if (sql.length > 200_000) return NextResponse.json({ error: "too_large" }, { status: 413 });

  const statements = sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.replace(/^\s*(--[^\n]*\n\s*)+/, "").trim())
    .filter((s) => s.length > 0);

  for (const st of statements) {
    const low = st.toLowerCase();
    if (!ALLOWED_PREFIXES.some((p) => low.startsWith(p))) {
      return NextResponse.json(
        { error: "statement_not_allowed", statement: st.slice(0, 80) },
        { status: 400 }
      );
    }
  }

  const supabase = await getDbClient();
  for (let i = 0; i < statements.length; i++) {
    const { error } = await supabase.rpc("exec_sql_maintenance", { p_sql: statements[i] });
    if (error) {
      return NextResponse.json(
        {
          error: "statement_failed",
          index: i,
          statement: statements[i].slice(0, 120),
          message: error.message,
          hint: error.hint ?? null,
          applied: i,
        },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ ok: true, statements: statements.length });
}
