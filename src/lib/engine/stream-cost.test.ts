import { describe, expect, it } from "vitest";
import { analyseLine } from "./analyse";
import { pricePlan } from "./plan";
import { cacheHitRate } from "./stream-cost";
import { currentPlan } from "./levers";
import { fixtureContext, line } from "./test-fixtures";

const ctx = fixtureContext();
const currentCost = (overrides: Parameters<typeof line>[0]) => pricePlan(ctx, line(overrides), currentPlan(line(overrides))).cost;

describe("current cost", () => {
  it("prices input and output at list prices", () => {
    // big: 1,000 req × 1,000 in = 1M tokens × $10 = $10; 1,000 × 100 out = 0.1M × $50 = $5.
    expect(currentCost({})).toBeCloseTo(15, 10);
  });

  it("applies long-context prices to the whole request above the threshold", () => {
    // long, over 100,000 input tokens: 10 × 150,000 = 1.5M × $2 = $3; 10 × 1,000 out = 0.01M × $10 = $0.10.
    expect(currentCost({ modelId: "long", requestsPerMonth: 10, inputTokens: 150_000, outputTokens: 1000 })).toBeCloseTo(3.1, 10);
  });

  it("uses standard prices at exactly the threshold", () => {
    // 10 × 100,000 = 1M × $1 = $1; 0.01M × $5 = $0.05.
    expect(currentCost({ modelId: "long", requestsPerMonth: 10, inputTokens: 100_000, outputTokens: 1000 })).toBeCloseTo(1.05, 10);
  });

  it("includes an existing cache in the current cost", () => {
    // mid: 2,592 req/month = one every 1,000 s; TTL 3,600 s → hit rate 1 − e^−3.6 = 0.972676.
    // 5.184M prefix tokens × (0.972676 × $0.20 + 0.027324 × $2.00) = $1.291763. Uncached: 5.184M × $2 = $10.368.
    const caching = { modelId: "mid", requestsPerMonth: 2592, inputTokens: 2000, outputTokens: 0, repeatedPrefixPct: 100 };
    expect(currentCost({ ...caching, alreadyCaching: true })).toBeCloseTo(1.291763, 6);
    expect(currentCost({ ...caching, alreadyCaching: false })).toBeCloseTo(10.368, 10);
  });
});

describe("cache hit rate", () => {
  it("is 1 − exp(−TTL / average gap between requests)", () => {
    // 2,592 requests in a 2,592,000-second month → gap 1,000 s.
    expect(cacheHitRate(3600, 2592)).toBeCloseTo(0.972676, 6);
    expect(cacheHitRate(300, 2592)).toBeCloseTo(0.259182, 6);
  });

  it("is low for low traffic", () => {
    // 10 requests → gap 259,200 s; 1 − e^(−300 / 259,200) = 0.0011567.
    expect(cacheHitRate(300, 10)).toBeCloseTo(0.0011567, 7);
  });

  it("is zero with no requests", () => {
    expect(cacheHitRate(3600, 0)).toBe(0);
  });
});

describe("live prices on a change date", () => {
  it("doubles a Gemini 3.8 Flash line's cost from 2027-01-01", async () => {
    const { liveContext } = await import("./index");
    const flash = line({ modelId: "gemini-3.8-flash", requestsPerMonth: 1_000_000, inputTokens: 1000, outputTokens: 100 });
    const cost = (date: string) => {
      const result = analyseLine(liveContext(date), flash);
      return result.status === "priced" ? result.currentMonthlyCost : NaN;
    };
    // 1,000M in × $0.75 + 100M out × $3.75 = $1,125; then × $1.50 and $7.50 = $2,250.
    expect(cost("2026-12-31")).toBeCloseTo(1125, 6);
    expect(cost("2027-01-01")).toBeCloseTo(2250, 6);
  });
});
