import { describe, expect, it } from "vitest";
import { MODEL_CATALOG } from "./catalog";
import { priceAt } from "./price-at";
import { modelPricingSchema, type ModelPricing } from "./schema";

const model = (id: string): ModelPricing => {
  const found = MODEL_CATALOG.find((m) => m.id === id);
  if (!found) throw new Error(`no model ${id}`);
  return found;
};

describe("priceAt: Gemini 3.8 Flash price rise on 2027-01-01", () => {
  const flash = model("gemini-3.8-flash");

  it("keeps the 2026 prices on 2026-12-31", () => {
    const priced = priceAt(flash, "2026-12-31");
    expect([priced.inputPerMTok, priced.outputPerMTok]).toEqual([0.75, 3.75]);
    expect(priced.cache.readPerMTok).toBe(0.075);
    expect(priced.cache.storagePerMTokHour).toBe(0.5);
    expect(priced.batch).toMatchObject({ inputPerMTok: 0.375, outputPerMTok: 1.875, cacheReadPerMTok: 0.0375 });
  });

  it("uses the 2027 prices from 2027-01-01", () => {
    const priced = priceAt(flash, "2027-01-01");
    expect([priced.inputPerMTok, priced.outputPerMTok]).toEqual([1.5, 7.5]);
    expect(priced.cache.readPerMTok).toBe(0.15);
    expect(priced.cache.storagePerMTokHour).toBe(1);
    expect(priced.batch).toMatchObject({ inputPerMTok: 0.75, outputPerMTok: 3.75, cacheReadPerMTok: 0.075 });
  });
});

describe("priceAt: Gemini 4 cache write change on 2027-01-12", () => {
  it.each([
    ["gemini-4-carbon", 5, 2],
    ["gemini-4-neon", 3.75, 1.5],
  ])("%s: writes at the input rate on 2027-01-11, at 1.25x from 2027-01-12", (id, writePrice, batchInput) => {
    const before = priceAt(model(id), "2027-01-11");
    expect(before.cache.writeBilling).toBe("input-rate");
    expect(before.cache.writes).toEqual([]);

    const after = priceAt(model(id), "2027-01-12");
    expect(after.cache.writeBilling).toBe("listed");
    expect(after.cache.writes.map((w) => w.perMTok)).toEqual([writePrice]);
    expect(after.batch?.cacheWritePerMTok).toBe(batchInput);
    expect(after.inputPerMTok).toBe(before.inputPerMTok);
  });

  it("does not apply to Gemini Helium, which is not documented as a Gemini 4 model", () => {
    expect(priceAt(model("gemini-helium"), "2027-06-01").cache.writeBilling).toBe("input-rate");
  });
});

describe("priceAt", () => {
  it("returns a schema-valid model on every change date and the day before", () => {
    for (const m of MODEL_CATALOG) {
      for (const change of m.priceChanges) {
        const dayBefore = new Date(Date.parse(change.effectiveFrom) - 86_400_000).toISOString().slice(0, 10);
        for (const date of [dayBefore, change.effectiveFrom]) {
          const result = modelPricingSchema.safeParse(priceAt(m, date));
          expect(result.error?.issues ?? [], `${m.id} on ${date}`).toEqual([]);
        }
      }
    }
  });

  it("leaves a model with no price changes untouched", () => {
    const astra = model("gpt-6.3-astra");
    expect(priceAt(astra, "2030-01-01")).toEqual(astra);
  });
});
