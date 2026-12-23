import { z } from "zod";

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;

/** "legacy": an older model still on the official pricing page. It can be a user's current model but is never recommended. */
export const LINEUP_ROLES = ["flagship", "mid", "small", "legacy"] as const;

const usdPerMTok = z.number().nonnegative();

const ttlSecondsSchema = z.number().int().positive().nullable();

const cacheWriteSchema = z.object({
  ttl: z.string().min(1),
  ttlSeconds: ttlSecondsSchema,
  perMTok: usdPerMTok,
});

export const CACHE_ACTIVATION_MODES = ["automatic", "opt-in"] as const;

/** How caching starts: "automatic" with no request change, "opt-in" via a request parameter, null if the docs don't say. */
const cacheActivationSchema = z.object({
  mode: z.enum(CACHE_ACTIVATION_MODES).nullable(),
  evidence: z.string().min(1),
  source: z.url(),
});

const cacheSchema = z.object({
  activation: cacheActivationSchema,
  readPerMTok: usdPerMTok.nullable(),
  /**
   * "listed": the provider publishes write prices (see `writes`).
   * "input-rate": the provider documents no write surcharge, so writes cost the normal input rate.
   * "undocumented": the provider says nothing about write cost.
   */
  writeBilling: z.enum(["listed", "input-rate", "undocumented"]),
  writes: z.array(cacheWriteSchema),
  storagePerMTokHour: usdPerMTok.nullable(),
  minTokens: z.number().int().positive().nullable(),
  defaultTtlSeconds: ttlSecondsSchema,
  ttlNote: z.string().min(1).nullable(),
});

const batchSchema = z.object({
  inputPerMTok: usdPerMTok,
  outputPerMTok: usdPerMTok,
  cacheReadPerMTok: usdPerMTok.nullable(),
  /** null: no separate batch write price is published, so the standard write price is scaled by the batch discount. */
  cacheWritePerMTok: usdPerMTok.nullable(),
  /** "listed": per-model batch prices are published. "documented-discount": derived from a documented flat discount. */
  basis: z.enum(["listed", "documented-discount"]),
});

const longContextSchema = z.object({
  thresholdInputTokens: z.number().int().positive(),
  inputPerMTok: usdPerMTok,
  outputPerMTok: usdPerMTok,
  cacheReadPerMTok: usdPerMTok.nullable(),
  cacheWrites: z.array(cacheWriteSchema),
  batchInputPerMTok: usdPerMTok.nullable(),
  batchOutputPerMTok: usdPerMTok.nullable(),
});

const offPeakSchema = z.object({
  inputPerMTok: usdPerMTok,
  outputPerMTok: usdPerMTok,
  cacheReadPerMTok: usdPerMTok.nullable(),
  schedule: z.string().min(1),
});

/** A published future price. From `effectiveFrom` (inclusive), each field in `set` replaces the model's field. */
const priceChangeSchema = z.object({
  effectiveFrom: z.iso.date(),
  note: z.string().min(1),
  source: z.url(),
  set: z
    .object({
      inputPerMTok: usdPerMTok,
      outputPerMTok: usdPerMTok,
      cache: cacheSchema,
      batch: batchSchema.nullable(),
    })
    .partial(),
});

export const modelPricingSchema = z
  .object({
    id: z.string().min(1),
    displayName: z.string().min(1),
    provider: z.enum(PROVIDERS),
    weightsBy: z.string().min(1),
    lineupRole: z.enum(LINEUP_ROLES),
    inputPerMTok: usdPerMTok,
    outputPerMTok: usdPerMTok,
    cache: cacheSchema,
    batch: batchSchema.nullable(),
    batchStacksWithCache: z.boolean().nullable(),
    longContext: longContextSchema.nullable(),
    offPeak: offPeakSchema.nullable(),
    contextWindowTokens: z.number().int().positive(),
    priceChanges: z.array(priceChangeSchema),
    sources: z.object({
      pricing: z.url(),
      model: z.url(),
      caching: z.url().nullable(),
      batch: z.url().nullable(),
    }),
    checkedAt: z.iso.date(),
    notes: z.array(z.string().min(1)),
  })
  .superRefine((model, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    const { cache, batch, longContext, offPeak, priceChanges } = model;
    const dates = priceChanges.map((c) => c.effectiveFrom);
    if (dates.some((d, i) => i > 0 && d <= (dates[i - 1] ?? ""))) {
      fail("price changes must be in strictly ascending date order");
    }

    if (cache.readPerMTok !== null && cache.readPerMTok > model.inputPerMTok) {
      fail("cache read must not cost more than standard input");
    }
    if ((cache.writeBilling === "listed") !== cache.writes.length > 0) {
      fail("cache writes must be listed exactly when writeBilling is 'listed'");
    }
    if (batch && (batch.inputPerMTok > model.inputPerMTok || batch.outputPerMTok > model.outputPerMTok)) {
      fail("batch prices must not exceed standard prices");
    }
    if (batch === null && model.batchStacksWithCache !== null) {
      fail("batchStacksWithCache must be null when batch is unsupported");
    }
    if (longContext && longContext.thresholdInputTokens >= model.contextWindowTokens) {
      fail("long-context threshold must be inside the context window");
    }
    if (longContext && (longContext.inputPerMTok < model.inputPerMTok || longContext.outputPerMTok < model.outputPerMTok)) {
      fail("long-context prices must not be lower than standard prices");
    }
    if (offPeak && (offPeak.inputPerMTok > model.inputPerMTok || offPeak.outputPerMTok > model.outputPerMTok)) {
      fail("off-peak prices must not exceed standard prices");
    }
  });

export const modelCatalogSchema = z
  .array(modelPricingSchema)
  .min(1)
  .superRefine((models, ctx) => {
    const ids = models.map((m) => m.id);
    const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (duplicates.length > 0) {
      ctx.addIssue({ code: "custom", message: `duplicate model ids: ${duplicates.join(", ")}` });
    }
  });

export type Provider = (typeof PROVIDERS)[number];
export type LineupRole = (typeof LINEUP_ROLES)[number];
export type ModelPricing = z.infer<typeof modelPricingSchema>;
export type PriceChange = z.infer<typeof priceChangeSchema>;
export type CacheActivationMode = (typeof CACHE_ACTIVATION_MODES)[number];
