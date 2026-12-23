import type { ModelPricing } from "@/lib/pricing/schema";

export const ASSUMED_TTL_SECONDS = 300;

export type Rates = {
  input: number;
  output: number;
  cacheRead: number | null;
  cacheWrite: number;
  /** Notes on rates that were derived rather than read from a price list. */
  assumptions: readonly string[];
};

type CacheWrite = ModelPricing["cache"]["writes"][number];

export const usesLongContext = (model: ModelPricing, inputTokens: number): boolean =>
  model.longContext !== null && inputTokens > model.longContext.thresholdInputTokens;

export const cacheTtlSeconds = (model: ModelPricing): { seconds: number; assumed: boolean } =>
  model.cache.defaultTtlSeconds === null
    ? { seconds: ASSUMED_TTL_SECONDS, assumed: true }
    : { seconds: model.cache.defaultTtlSeconds, assumed: false };

const defaultWrite = (writes: readonly CacheWrite[], ttl: number | null): CacheWrite | undefined =>
  writes.find((w) => w.ttlSeconds === ttl) ?? writes[0];

const writePrice = (model: ModelPricing, writes: readonly CacheWrite[], inputRate: number) => {
  const listed = defaultWrite(writes, model.cache.defaultTtlSeconds);
  if (listed) return { price: listed.perMTok, assumptions: [] };
  const assumptions =
    model.cache.writeBilling === "undocumented"
      ? [`${model.displayName}: cache write cost is not documented, so writes are assumed to cost the normal input price.`]
      : [];
  return { price: inputRate, assumptions };
};

/** Real-time prices. Long-context prices apply to the whole request, as every provider in the catalog bills them. */
export const standardRates = (model: ModelPricing, inputTokens: number): Rates => {
  const lc = usesLongContext(model, inputTokens) ? model.longContext : null;
  const input = lc?.inputPerMTok ?? model.inputPerMTok;
  const write = writePrice(model, lc?.cacheWrites ?? model.cache.writes, input);
  return {
    input,
    output: lc?.outputPerMTok ?? model.outputPerMTok,
    cacheRead: lc ? lc.cacheReadPerMTok : model.cache.readPerMTok,
    cacheWrite: write.price,
    assumptions: write.assumptions,
  };
};

/** Batch prices, or null if the model has no batch price for this request size. */
export const batchRates = (model: ModelPricing, inputTokens: number): Rates | null => {
  const { batch } = model;
  if (!batch) return null;
  const lc = usesLongContext(model, inputTokens) ? model.longContext : null;
  const input = lc ? lc.batchInputPerMTok : batch.inputPerMTok;
  const output = lc ? lc.batchOutputPerMTok : batch.outputPerMTok;
  if (input === null || output === null) return null;

  const standard = standardRates(model, inputTokens);
  const discount = standard.input > 0 ? input / standard.input : 1;
  const listedRead = lc ? null : batch.cacheReadPerMTok;
  const listedWrite = lc ? null : batch.cacheWritePerMTok;
  const scaled: string[] = [];
  if (listedRead === null && standard.cacheRead !== null) scaled.push("read");
  if (listedWrite === null) scaled.push("write");

  return {
    input,
    output,
    cacheRead: listedRead ?? (standard.cacheRead === null ? null : standard.cacheRead * discount),
    cacheWrite: listedWrite ?? standard.cacheWrite * discount,
    assumptions: [
      ...standard.assumptions,
      ...(scaled.length > 0
        ? [`${model.displayName}: no batch cache ${scaled.join(" or ")} price is listed, so the standard cache price is scaled by the batch discount (×${round(discount)}).`]
        : []),
    ],
  };
};

const round = (n: number): number => Math.round(n * 1000) / 1000;
