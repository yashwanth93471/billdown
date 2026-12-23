import { describe, expect, it } from "vitest";
import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "./quality-tiers";
import { analyseLine, analyseWorkload, type PricedLine } from "./analyse";
import { liveContext } from "./index";
import { LEVERS } from "./levers";
import type { EngineContext } from "./plan";
import { fixtureContext, line } from "./test-fixtures";

const priced = (ctx: EngineContext, overrides: Parameters<typeof line>[0]): PricedLine => {
  const result = analyseLine(ctx, line(overrides));
  if (result.status !== "priced") throw new Error(result.error);
  return result;
};

const noRouting = fixtureContext(0);
const routing30 = fixtureContext(30);
const chosenModel = (r: PricedLine) => r.steps.afterDowngrade.plan[0]?.modelId;
const sumOfSavings = (r: PricedLine) => LEVERS.reduce((s, l) => s + r.savings[l], 0);

/** Steady traffic: 2,592 requests a month is one every 1,000 seconds. */
const STEADY = { requestsPerMonth: 2592, inputTokens: 2000, outputTokens: 0 } as const;

describe("downgrade", () => {
  it("moves to the cheapest model that meets the requirement", () => {
    // big $15 → frontier-cheap: 1M × $3 + 0.1M × $15 = $4.50.
    const r = priced(noRouting, {});
    expect(chosenModel(r)).toBe("frontier-cheap");
    expect(r.savings.downgrade).toBeCloseTo(10.5, 10);
  });

  it("respects the tier allowed for each task", () => {
    // Chat "good enough" allows strong but not efficient: nostack 1M × $1 + 0.1M × $4 = $1.40.
    expect(chosenModel(priced(noRouting, { qualityRequirement: "good-enough" }))).toBe("nostack");
    // Classification "cheapest that works" allows efficient: small $0.70.
    expect(chosenModel(priced(noRouting, { taskType: "classification-extraction", qualityRequirement: "cheapest-that-works" }))).toBe("small");
    // Code generation never drops to efficient, even for "cheapest that works".
    expect(chosenModel(priced(noRouting, { taskType: "code-generation", qualityRequirement: "cheapest-that-works" }))).toBe("nostack");
  });

  it("never picks a legacy or unrated model, even when it is cheapest", () => {
    for (const taskType of TASK_TYPES) {
      for (const qualityRequirement of QUALITY_REQUIREMENTS) {
        const r = priced(routing30, { taskType, qualityRequirement, repeatedPrefixPct: 50, canWaitPct: 50 });
        const used = [...r.optimised.plan.map((s) => s.modelId), ...r.options.map((o) => o.modelId)];
        expect(used, `${taskType} / ${qualityRequirement}`).not.toContain("legacy-cheap");
        expect(used, `${taskType} / ${qualityRequirement}`).not.toContain("unrated-cheap");
      }
    }
  });

  it("keeps the current model and says so when nothing cheaper is recommendable", () => {
    const r = priced(noRouting, { modelId: "frontier-cheap" });
    expect(chosenModel(r)).toBe("frontier-cheap");
    expect(r.savings.downgrade).toBe(0);
    expect(r.reason).toMatch(/No recommendable model is cheaper than frontier-cheap/);
  });

  it("only suggests models whose context window fits, and warns when the current one doesn't", () => {
    // 300,000 input tokens exceed big's 200,000 window; only "long" (1M) fits.
    const r = priced(noRouting, { qualityRequirement: "good-enough", inputTokens: 300_000, requestsPerMonth: 10 });
    expect(chosenModel(r)).toBe("long");
    expect(r.options.map((o) => o.modelId)).toEqual(["long"]);
    expect(r.warnings.some((w) => /larger than big's 200,000-token context window/.test(w))).toBe(true);
  });
});

describe("routing", () => {
  it("sends the assumed easy share to the cheapest model that works", () => {
    // mid $3 → nostack $1.40 (downgrade $1.60). Then 30% to small ($0.70): 0.3 × ($1.40 − $0.70) = $0.21.
    const r = priced(routing30, { modelId: "mid", qualityRequirement: "good-enough" });
    expect(r.steps.routing.targetId).toBe("small");
    expect(r.savings.downgrade).toBeCloseTo(1.6, 10);
    expect(r.savings.routing).toBeCloseTo(0.21, 10);
  });

  it("never routes or moves 'must stay frontier' below frontier, on live prices", () => {
    const ctx = liveContext("2026-12-23");
    for (const model of MODEL_CATALOG) {
      for (const taskType of TASK_TYPES) {
        const r = priced(ctx, { modelId: model.id, taskType, qualityRequirement: "must-stay-frontier", repeatedPrefixPct: 60, canWaitPct: 30 });
        expect(r.steps.routing.targetId, `${model.id} / ${taskType}`).toBeNull();
        expect(r.savings.routing).toBe(0);
        for (const stream of r.optimised.plan) {
          const placement = ctx.tiers[stream.modelId]?.[taskType];
          const frontier = placement?.status === "rated" && placement.tier === "frontier";
          expect(stream.modelId === model.id || frontier, `${model.id} / ${taskType} → ${stream.modelId}`).toBe(true);
        }
      }
    }
  });
});

describe("caching", () => {
  const cachingLine = { ...STEADY, qualityRequirement: "good-enough", repeatedPrefixPct: 80 } as const;

  it("prices the cache on the recommended model, not the replaced one", () => {
    // big → nostack. Monthly input 5.184M: 1.0368M uncached × $1 = $1.0368;
    // 4.1472M prefix × (0.972676 × $0.10 + 0.027324 × $1.00) = $0.516705 → $1.553505. Without cache $5.184.
    const r = priced(noRouting, cachingLine);
    expect(r.optimised.plan.map((s) => s.modelId)).toEqual(["nostack"]);
    expect(r.optimised.streams[0]?.hitRate).toBeCloseTo(0.972676, 6);
    expect(r.savings.downgrade).toBeCloseTo(51.84 - 5.184, 6);
    expect(r.savings.caching).toBeCloseTo(5.184 - 1.553505, 6);
    // Caching big itself (TTL 300 s, hit rate 0.259182, writes $12.50) would save only $1.993105.
    expect(r.standaloneSavings.caching).toBeCloseTo(51.84 - 49.846895, 6);
  });

  it("gives no caching saving below the minimum token count", () => {
    // mid's minimum is 1,000 tokens; 99.9% of 1,000 is 999.
    const below = priced(noRouting, { ...STEADY, modelId: "mid", inputTokens: 1000, repeatedPrefixPct: 99.9 });
    expect(below.savings.caching).toBe(0);
    expect(below.standaloneSavings.caching).toBe(0);
    const at = priced(noRouting, { ...STEADY, modelId: "mid", inputTokens: 1000, repeatedPrefixPct: 100 });
    expect(at.savings.caching).toBeGreaterThan(0);
  });

  it("gives a low hit rate for low traffic, and no saving when that makes caching cost more", () => {
    // frontier-cheap, 10 requests, TTL 3,600 s: hit rate 1 − e^(−3,600 / 259,200) = 0.013793.
    const low = priced(noRouting, { modelId: "frontier-cheap", requestsPerMonth: 10, inputTokens: 2000, repeatedPrefixPct: 100 });
    expect(low.optimised.streams[0]?.hitRate).toBeCloseTo(0.013793, 6);
    // big, 10 requests, TTL 300 s: hit rate 0.0011567, so almost every request pays the $12.50 write instead of $10 input.
    const big = priced(noRouting, { requestsPerMonth: 10, inputTokens: 2000, repeatedPrefixPct: 100 });
    expect(big.standaloneSavings.caching).toBe(0);
  });

  it("does not credit 'already caching' as a new saving", () => {
    // mid, 100% prefix: 5.184M × $2 = $10.368 uncached; $1.291763 cached.
    const fresh = priced(noRouting, { ...STEADY, modelId: "mid", repeatedPrefixPct: 100 });
    const already = priced(noRouting, { ...STEADY, modelId: "mid", repeatedPrefixPct: 100, alreadyCaching: true });
    expect(fresh.savings.caching).toBeCloseTo(10.368 - 1.291763, 6);
    expect(already.currentMonthlyCost).toBeCloseTo(1.291763, 6);
    expect(already.savings.caching).toBe(0);
    expect(already.standaloneSavings.caching).toBe(0);
  });
});

describe("batch", () => {
  it("discounts only the share that can wait", () => {
    // mid: 1M × $2 + 0.1M × $10 = $3.00; 40% at half price saves 0.4 × 0.5 × $3.00 = $0.60.
    const r = priced(noRouting, { modelId: "mid", canWaitPct: 40 });
    expect(r.currentMonthlyCost).toBeCloseTo(3, 10);
    expect(r.savings.batch).toBeCloseTo(0.6, 10);
    expect(r.optimisedMonthlyCost).toBeCloseTo(2.4, 10);
  });

  it("stacks with caching when batchStacksWithCache is true", () => {
    // mid cached costs $1.291763; batch halves the cached price on the 50% that can wait: saving $0.322941.
    const r = priced(noRouting, { ...STEADY, modelId: "mid", repeatedPrefixPct: 100, canWaitPct: 50, alreadyCaching: true });
    expect(r.savings.batch).toBeCloseTo(1.291763 / 4, 6);
  });

  it("keeps caching instead of batch when they don't stack and caching is cheaper", () => {
    // nostack cached ≈ $0.1246 per 1M prefix tokens; batch without cache is $0.50, so batch is rejected.
    const r = priced(noRouting, { ...STEADY, modelId: "nostack", repeatedPrefixPct: 100, canWaitPct: 50, alreadyCaching: true });
    expect(r.savings.batch).toBe(0);
    expect(r.optimised.plan[0]?.batchShare).toBe(0);
  });

  it("uses batch instead of caching on the waitable share when batch is cheaper and they don't stack", () => {
    // nostack, 10 requests × 200,000 tokens = 2M. Hit rate h = 1 − e^(−3,600 / 259,200) = 0.01379288.
    // Cached: 2M × (h × $0.10 + (1 − h) × $1) = 2 × (1 − 0.9h) = $1.97517281.
    // Batch half at $0.50 without cache: $0.98758641 + $0.50 = $1.48758641; batch saves $0.48758641.
    const r = priced(noRouting, { modelId: "nostack", requestsPerMonth: 10, inputTokens: 200_000, outputTokens: 0, repeatedPrefixPct: 100, canWaitPct: 50 });
    expect(r.savings.caching).toBeCloseTo(2 - 1.97517281, 7);
    expect(r.savings.batch).toBeCloseTo(0.48758641, 7);
  });

  it("treats undocumented stacking as not stacking and says so", () => {
    const r = priced(noRouting, { ...STEADY, modelId: "nullstack", repeatedPrefixPct: 100, canWaitPct: 50, alreadyCaching: true });
    expect(r.savings.batch).toBe(0);
    expect(r.assumptions.some((a) => /stack is not documented/.test(a))).toBe(true);
  });
});

describe("savings arithmetic", () => {
  const lines = TASK_TYPES.flatMap((taskType) =>
    QUALITY_REQUIREMENTS.flatMap((qualityRequirement) =>
      [0, 50, 100].map((share) => ({ taskType, qualityRequirement, repeatedPrefixPct: share, canWaitPct: share, ...STEADY })),
    ),
  );

  it("adds incremental savings up to current minus optimised, never negative (fixtures)", () => {
    for (const modelId of ["big", "mid", "nostack", "nullstack", "small", "legacy-cheap", "unrated-cheap", "long"]) {
      for (const l of lines) {
        const r = priced(routing30, { ...l, modelId });
        expect(Math.abs(sumOfSavings(r) - (r.currentMonthlyCost - r.optimisedMonthlyCost))).toBeLessThan(1e-9);
        for (const lever of LEVERS) expect(r.savings[lever]).toBeGreaterThanOrEqual(0);
        for (const lever of LEVERS) expect(r.standaloneSavings[lever]).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("adds incremental savings up exactly on live prices for every model", () => {
    const ctx = liveContext("2026-12-23");
    for (const model of MODEL_CATALOG) {
      for (const l of lines.filter((_, i) => i % 7 === 0)) {
        const r = priced(ctx, { ...l, modelId: model.id, requestsPerMonth: 100_000, inputTokens: 5000, outputTokens: 500 });
        const gap = r.currentMonthlyCost - r.optimisedMonthlyCost;
        expect(Math.abs(sumOfSavings(r) - gap), model.id).toBeLessThan(1e-9 * Math.max(1, r.currentMonthlyCost));
        for (const lever of LEVERS) expect(r.savings[lever], `${model.id} ${lever}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("returns zero savings for an already efficient workload", () => {
    const r = priced(routing30, { modelId: "small", taskType: "classification-extraction", qualityRequirement: "cheapest-that-works" });
    for (const lever of LEVERS) expect(r.savings[lever]).toBe(0);
    expect(r.optimisedMonthlyCost).toBe(r.currentMonthlyCost);
    expect(r.recommendedChange).toBe("Keep your current setup.");
  });
});

describe("report", () => {
  it("keeps the committed-capacity discount out of the headline", () => {
    const report = analyseWorkload(noRouting, { lines: [line(), line({ id: "l2", modelId: "mid", canWaitPct: 40 })] });
    const { totals } = report;
    // Line 1: $15 → $4.50. Line 2: $3.00 → $2.40. Optimised $6.90, so committed = 20% × $6.90 = $1.38.
    expect(totals.currentMonthlyCost).toBeCloseTo(18, 10);
    expect(totals.optimisedMonthlyCost).toBeCloseTo(6.9, 10);
    expect(totals.monthlySavings).toBeCloseTo(11.1, 10);
    expect(totals.annualSavings).toBeCloseTo(133.2, 10);
    expect(totals.committedDiscount).toBeCloseTo(1.38, 10);
    const leverTotal = LEVERS.reduce((s, l) => s + totals.savingsByLever[l], 0);
    expect(leverTotal).toBeCloseTo(totals.monthlySavings, 10);
  });

  it("explains tokenizer, reasoning tokens, quality testing and unrated models", () => {
    const notes = analyseWorkload(noRouting, { lines: [line()] }).notes.join(" ");
    expect(notes).toMatch(/tokenizer/);
    expect(notes).toMatch(/Reasoning \(thinking\) tokens are billed as output/);
    expect(notes).toMatch(/Test any recommended model on your own data/);
    expect(notes).toMatch(/open-weight models on Groq, can be priced .* never recommended/);
  });
});

describe("edge cases", () => {
  it("prices zero requests and zero tokens at $0 with no savings", () => {
    for (const overrides of [{ requestsPerMonth: 0 }, { inputTokens: 0, outputTokens: 0 }]) {
      const r = priced(routing30, { ...overrides, repeatedPrefixPct: 100, canWaitPct: 100, qualityRequirement: "good-enough" });
      expect(r.currentMonthlyCost).toBe(0);
      expect(r.optimisedMonthlyCost).toBe(0);
      for (const lever of LEVERS) expect(r.savings[lever]).toBe(0);
      expect(r.warnings).toContain("This line has no requests or no tokens, so it costs $0.");
    }
  });

  it("handles 0% and 100% shares", () => {
    const none = priced(noRouting, { ...STEADY, modelId: "mid", repeatedPrefixPct: 0, canWaitPct: 0 });
    expect(none.savings.caching).toBe(0);
    expect(none.savings.batch).toBe(0);
    // 100% can wait, no cache: the whole $10.368 goes to batch at half price.
    const all = priced(noRouting, { ...STEADY, modelId: "mid", repeatedPrefixPct: 0, canWaitPct: 100 });
    expect(all.savings.batch).toBeCloseTo(10.368 / 2, 10);
  });

  it("returns an error line for an unknown model instead of throwing", () => {
    const result = analyseLine(noRouting, line({ modelId: "gpt-imaginary" }));
    expect(result.status).toBe("error");
    const report = analyseWorkload(noRouting, { lines: [line({ modelId: "gpt-imaginary" }), line({ id: "l2" })] });
    expect(report.totals.currentMonthlyCost).toBeCloseTo(15, 10);
  });

  it("lists up to three options with price, tier and trade-off", () => {
    const r = priced(noRouting, { qualityRequirement: "good-enough" });
    expect(r.options).toHaveLength(3);
    expect(r.options.map((o) => o.optimisedMonthlyCost)).toEqual([...r.options.map((o) => o.optimisedMonthlyCost)].sort((a, b) => a - b));
    for (const o of r.options) {
      expect(["frontier", "strong", "efficient"]).toContain(o.tier);
      expect(o.tradeOff.length).toBeGreaterThan(0);
    }
  });
});
