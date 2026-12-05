import { describe, expect, it, vi } from "vitest";
import { runScanStep } from "./scan-step-budget";

describe("runScanStep", () => {
  it("degrada si el paso supera el presupuesto", async () => {
    vi.useFakeTimers();
    const p = runScanStep("s1", "slow", 50, () => new Promise(() => {}));
    await vi.advanceTimersByTimeAsync(60);
    const out = await p;
    vi.useRealTimers();
    expect(out.degraded).toBe(true);
    expect(out.ok).toBe(false);
  });
});