import { describe, expect, test } from "vitest";
import { DEFAULT_INPUTS, simulate } from "@/lib/simulator";
import { assess, DEFAULT_STATUSES } from "@/lib/meddpicc";

describe("pipeline simulator", () => {
  test("default illustrative assumptions match the approved prototype", () => {
    const r = simulate(DEFAULT_INPUTS);
    expect(r.netNewAcv).toBe(360000);
    expect(r.expansionAcv).toBe(240000);
    expect(r.netNewDeals).toBe(12); // 360,000 / 30,000
    expect(r.expansionDeals).toBe(12); // 240,000 / 20,000
    expect(r.netNewQualified).toBe(48); // 12 / 25%
    expect(r.expansionQualified).toBe(30); // 12 / 40%
    expect(r.totalQualified).toBe(78);
    expect(r.pipeNeeded).toBeCloseTo(2040000); // 1.44m + 0.6m
    expect(r.impliedCoverage).toBeCloseTo(3.4);
    expect(r.pipeAtTarget).toBe(1800000);
    expect(r.gap).toBeCloseTo(240000);
  });

  test("deals round up, so booked ACV never falls short of quota", () => {
    const r = simulate({ ...DEFAULT_INPUTS, netNewDeal: 35000 });
    expect(r.netNewDeals * 35000).toBeGreaterThanOrEqual(r.netNewAcv);
  });

  test("100% net-new and 0% net-new extremes", () => {
    const all = simulate({ ...DEFAULT_INPUTS, netNewSharePct: 100 });
    expect(all.expansionDeals).toBe(0);
    expect(all.expansionQualified).toBe(0);
    const none = simulate({ ...DEFAULT_INPUTS, netNewSharePct: 0 });
    expect(none.netNewDeals).toBe(0);
    expect(none.totalDeals).toBe(30);
  });

  test("coverage equal to 1 / win rate leaves no gap for a single motion", () => {
    const r = simulate({ ...DEFAULT_INPUTS, netNewSharePct: 100, netNewWinPct: 25, coverage: 4 });
    expect(r.gap).toBeCloseTo(0);
  });

  test("quarterly ACV sums to the annual quota", () => {
    const r = simulate(DEFAULT_INPUTS);
    expect(r.quarterly.totalAcv * 4).toBe(DEFAULT_INPUTS.quota);
  });
});

describe("MEDDPICC workspace", () => {
  const keys = ["M", "E", "DC", "DP", "PP", "I", "CH", "CO"];
  test("defaults: 3 of 8 confirmed, gaps listed first", () => {
    const a = assess(DEFAULT_STATUSES, keys);
    expect(a.confirmed).toBe(3);
    expect(a.category).toBe("Pipeline");
    expect(a.nextKeys.slice(0, 2)).toEqual(["PP", "CO"]);
  });
  test("commit candidate only when E, DP, PP and CH are confirmed", () => {
    const all = Object.fromEntries(keys.map((k) => [k, "c"])) as Record<string, "c">;
    expect(assess(all, keys).category).toBe("Commit candidate");
    expect(assess({ ...all, PP: "p" }, keys).category).toBe("Best case");
  });
});
