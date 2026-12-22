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

const cacheSchema = z.object({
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

const promotionSchema = z.object({
  note: z.string().min(1),
  endsOn: z.iso.date(),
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
    promotion: promotionSchema.nullable(),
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
    const { cache, batch, longContext, offPeak } = model;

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
