import { promiseWithTimeout } from "@/lib/ops/promise-timeout";

export type ScanStepResult<T> =
  | { ok: true; value: T; ms: number; degraded: false }
  | { ok: false; value: null; ms: number; degraded: true; error: string };

/** Ejecuta un paso del escáner con presupuesto; al superarlo degrada en lugar de tumbar el scan. */
export async function runScanStep<T>(
  scanId: string,
  step: string,
  budgetMs: number,
  fn: () => Promise<T>
): Promise<ScanStepResult<T>> {
  const started = Date.now();
  try {
    const value = await promiseWithTimeout(fn(), budgetMs, `scan_step_${step}_timeout`);
    const ms = Date.now() - started;
    console.info("scan_step", { scanId, step, ms, degraded: false });
    return { ok: true, value, ms, degraded: false };
  } catch (e) {
    const ms = Date.now() - started;
    const error = e instanceof Error ? e.message : String(e);
    console.warn("scan_step_degraded", { scanId, step, ms, error });
    return { ok: false, value: null, ms, degraded: true, error };
  }
}