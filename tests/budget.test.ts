import { describe, expect, test } from "vitest";
import { MemoryBudgetStore, siteBudgetKeys } from "@/lib/store/budget";
import { MemoryLimiter, visitorWindows } from "@/lib/store/ratelimit";
import { actualCostMicro, reservationMicro, usdToMicro } from "@/lib/ai/cost";
import { MODELS } from "@/lib/ai/models";

const keys = siteBudgetKeys("test:", "2026-12-16");
const base = { keys, questionLimit: 50, capMicro: usdToMicro(3), reservationTtlMs: 600_000, keyTtlSec: 172800 };

describe("cost arithmetic", () => {
  test("Sonnet worst case at the caps is $0.04125 per question; 50 questions stay under $3", () => {
    const r = reservationMicro(10_000, 1.05, 1500, MODELS["claude-sonnet-5-5"].prices);
    expect(r).toBe(41_250);
    expect(r * 50).toBeLessThan(usdToMicro(3));
  });
  test("Haiku worst case is about $0.0021 per question", () => {
    expect(reservationMicro(10_000, 1.05, 1500, MODELS["claude-haiku-5-5"].prices)).toBe(2063);
  });
  test("actual cost uses all four usage counts at their own prices", () => {
    const p = MODELS["claude-sonnet-5-5"].prices;
    const micro = actualCostMicro({ input_tokens: 1000, cache_creation_input_tokens: 0, cache_read_input_tokens: 5000, output_tokens: 300 }, p);
    expect(micro).toBe(1000 * 2 + 5000 * 0.1 + 300 * 10);
  });
  test("a reservation is never below the actual cost of a request within the caps", () => {
    const p = MODELS["claude-sonnet-5-5"].prices;
    const reserved = reservationMicro(8000, 1.05, 1500, p);
    const worstActual = actualCostMicro({ input_tokens: 0, cache_creation_input_tokens: 8000, cache_read_input_tokens: 0, output_tokens: 1500 }, p);
    expect(reserved).toBeGreaterThanOrEqual(worstActual);
  });
});

describe("atomic budget reservations (mocked store)", () => {
  test("refuses the 51st question", async () => {
    const s = new MemoryBudgetStore();
    for (let i = 0; i < 50; i++) expect((await s.reserve({ ...base, nowMs: 0, amountMicro: 100, id: `r${i}` })).ok).toBe(true);
    expect(await s.reserve({ ...base, nowMs: 0, amountMicro: 100, id: "r50" })).toEqual({ ok: false, reason: "question_limit" });
  });

  test("100 concurrent requests never exceed the cap or the question limit", async () => {
    const s = new MemoryBudgetStore();
    const amount = 70_000; // $0.07 each: only 42 fit in $3
    const results = await Promise.all(
      Array.from({ length: 100 }, (_, i) => s.reserve({ ...base, nowMs: 0, amountMicro: amount, id: `c${i}` })),
    );
    const ok = results.filter((r) => r.ok).length;
    expect(ok).toBe(42);
    const snap = await s.snapshot(keys, 0);
    expect(snap.reservedMicro).toBeLessThanOrEqual(usdToMicro(3));
  });

  test("settling replaces the reservation with the actual cost, freeing budget", async () => {
    const s = new MemoryBudgetStore();
    await s.reserve({ ...base, nowMs: 0, amountMicro: 2_900_000, id: "big" });
    expect((await s.reserve({ ...base, nowMs: 0, amountMicro: 200_000, id: "next" })).ok).toBe(false);
    await s.settle(keys, "big", 10_000);
    expect((await s.reserve({ ...base, nowMs: 0, amountMicro: 200_000, id: "next" })).ok).toBe(true);
    expect((await s.snapshot(keys, 0)).spentMicro).toBe(10_000);
  });

  test("an abandoned reservation expires after 10 minutes and is counted as spent, not released", async () => {
    const s = new MemoryBudgetStore();
    await s.reserve({ ...base, nowMs: 0, amountMicro: 41_250, id: "lost" });
    const snap = await s.snapshot(keys, 600_001);
    expect(snap.spentMicro).toBe(41_250);
    expect(snap.reservedMicro).toBe(0);
  });

  test("release un-counts the question (only for requests never sent)", async () => {
    const s = new MemoryBudgetStore();
    await s.reserve({ ...base, nowMs: 0, amountMicro: 100, id: "x" });
    expect(await s.release(keys, "x")).toBe(true);
    expect((await s.snapshot(keys, 0)).questions).toBe(0);
  });
});

describe("per-visitor rate limit (mocked store)", () => {
  test("3 per 5 minutes", async () => {
    const l = new MemoryLimiter();
    const w = visitorWindows("t:", "v1", 0, 3, 10);
    for (let i = 0; i < 3; i++) expect((await l.hit(w)).ok).toBe(true);
    expect(await l.hit(w)).toEqual({ ok: false, windowIndex: 0 });
  });
  test("10 per day across windows", async () => {
    const l = new MemoryLimiter();
    let ok = 0;
    for (let window = 0; window < 6; window++) {
      const w = visitorWindows("t:", "v2", window * 300_000, 3, 10);
      for (let i = 0; i < 3; i++) if ((await l.hit(w)).ok) ok++;
    }
    expect(ok).toBe(10);
  });
  test("visitors are counted separately", async () => {
    const l = new MemoryLimiter();
    for (let i = 0; i < 3; i++) await l.hit(visitorWindows("t:", "a", 0, 3, 10));
    expect((await l.hit(visitorWindows("t:", "b", 0, 3, 10))).ok).toBe(true);
  });
});
