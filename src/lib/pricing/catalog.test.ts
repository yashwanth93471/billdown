import { describe, expect, it } from "vitest";
import { MODEL_CATALOG } from "./catalog";
import { modelCatalogSchema, modelPricingSchema, PROVIDERS, type ModelPricing } from "./schema";

const firstModel = (): ModelPricing => {
  const model = MODEL_CATALOG[0];
  if (!model) throw new Error("catalog is empty");
  return structuredClone(model);
};

describe("pricing catalog", () => {
  it("passes the Zod schema", () => {
    const result = modelCatalogSchema.safeParse(MODEL_CATALOG);
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it("covers all six required providers with a flagship and a small model each", () => {
    for (const provider of PROVIDERS) {
      const roles = MODEL_CATALOG.filter((m) => m.provider === provider).map((m) => m.lineupRole);
      expect(roles, provider).toContain("flagship");
      expect(roles, provider).toContain("small");
    }
  });

  it("gives every listed cache write price a numeric lifetime", () => {
    for (const model of MODEL_CATALOG) {
      const writes = [...model.cache.writes, ...(model.longContext?.cacheWrites ?? [])];
      for (const write of writes) {
        expect(write.ttlSeconds, `${model.id} ${write.ttl}`).toBeGreaterThan(0);
      }
    }
  });

  it("records cache activation per provider as documented, with a source", () => {
    const expected = { openai: "automatic", anthropic: "opt-in", google: "automatic", mistral: null, deepseek: "automatic", groq: "automatic" };
    for (const model of MODEL_CATALOG) {
      expect(model.cache.activation.mode, model.id).toBe(expected[model.provider]);
      expect(new URL(model.cache.activation.source).protocol, model.id).toBe("https:");
    }
  });

  it("documents in notes why a provider has no mid-tier model", () => {
    for (const provider of PROVIDERS) {
      const models = MODEL_CATALOG.filter((m) => m.provider === provider);
      if (models.some((m) => m.lineupRole === "mid")) continue;
      const explained = models.some((m) => m.notes.some((n) => /no mid-tier/i.test(n)));
      expect(explained, provider).toBe(true);
    }
  });
});

describe("pricing schema", () => {
  it("rejects a cache read price above the input price", () => {
    const model = firstModel();
    model.cache.readPerMTok = model.inputPerMTok + 1;
    expect(modelPricingSchema.safeParse(model).success).toBe(false);
  });

  it("rejects listed write billing without write prices", () => {
    const model = firstModel();
    model.cache = { ...model.cache, writeBilling: "listed", writes: [] };
    expect(modelPricingSchema.safeParse(model).success).toBe(false);
  });

  it("rejects duplicate model ids", () => {
    expect(modelCatalogSchema.safeParse([firstModel(), firstModel()]).success).toBe(false);
  });
});
