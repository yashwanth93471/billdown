import type { ModelPricing } from "@/lib/pricing/schema";
import { batchRates, cacheTtlSeconds, standardRates, type Rates } from "./rates";

/** A 30-day month with requests spread evenly (Poisson arrivals). */
export const SECONDS_PER_MONTH = 30 * 24 * 60 * 60;
export const HOURS_PER_MONTH = 30 * 24;
const TOKENS_PER_MTOK = 1_000_000;

/** The per-request shape of a line, with shares as fractions (0–1). */
export type Traffic = {
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  prefixFraction: number;
};

/** One model's slice of a line's traffic. */
export type Stream = {
  modelId: string;
  /** Fraction of the line's requests on this model. */
  requestShare: number;
  caching: boolean;
  /** Fraction of this stream's requests sent through the batch API. */
  batchShare: number;
};

export type CostItem = { label: string; tokens: number; perMTok: number; cost: number };

export type StreamCost = {
  stream: Stream;
  requests: number;
  /** Requests actually priced at batch rates (0 if the model has no batch API). */
  batchedRequests: number;
  cachingApplied: boolean;
  hitRate: number | null;
  items: readonly CostItem[];
  cost: number;
  assumptions: readonly string[];
  warnings: readonly string[];
};

/** Probability that the previous request on this stream arrived within the cache lifetime. */
export const cacheHitRate = (ttlSeconds: number, requestsPerMonth: number): number =>
  requestsPerMonth <= 0 ? 0 : 1 - Math.exp(-ttlSeconds / (SECONDS_PER_MONTH / requestsPerMonth));

export type CacheEligibility = { eligible: true; assumptions: readonly string[] } | { eligible: false; reason: string };

export const cacheEligibility = (model: ModelPricing, traffic: Traffic): CacheEligibility => {
  const prefixTokens = traffic.inputTokens * traffic.prefixFraction;
  if (standardRates(model, traffic.inputTokens).cacheRead === null) {
    return { eligible: false, reason: `${model.displayName} has no documented cache read price, so caching is not priced.` };
  }
  if (prefixTokens <= 0) return { eligible: false, reason: "There is no repeated prefix to cache." };
  const { minTokens } = model.cache;
  if (minTokens === null) {
    return { eligible: true, assumptions: [`${model.displayName}: no minimum cacheable length is documented, so the prefix is assumed to qualify.`] };
  }
  if (prefixTokens < minTokens) {
    return {
      eligible: false,
      reason: `The repeated prefix (${Math.round(prefixTokens).toLocaleString("en-US")} tokens) is below ${model.displayName}'s ${minTokens.toLocaleString("en-US")}-token caching minimum.`,
    };
  }
  return { eligible: true, assumptions: [] };
};

const item = (label: string, tokens: number, perMTok: number): CostItem => ({
  label,
  tokens,
  perMTok,
  cost: (tokens / TOKENS_PER_MTOK) * perMTok,
});

const requestItems = (
  prefix: string,
  requests: number,
  traffic: Traffic,
  rates: Rates,
  hitRate: number | null,
): CostItem[] => {
  const output = item(`${prefix}output`, requests * traffic.outputTokens, rates.output);
  if (hitRate === null || rates.cacheRead === null) {
    return [item(`${prefix}input`, requests * traffic.inputTokens, rates.input), output];
  }
  const prefixTokens = requests * traffic.inputTokens * traffic.prefixFraction;
  return [
    item(`${prefix}uncached input`, requests * traffic.inputTokens - prefixTokens, rates.input),
    item(`${prefix}cache reads (hits)`, prefixTokens * hitRate, rates.cacheRead),
    item(`${prefix}cache writes (misses)`, prefixTokens * (1 - hitRate), rates.cacheWrite),
    output,
  ];
};

/** Monthly cost of one stream, itemised so every figure can be checked by hand. */
export const priceStream = (model: ModelPricing, traffic: Traffic, stream: Stream): StreamCost => {
  const requests = traffic.requestsPerMonth * stream.requestShare;
  const standard = standardRates(model, traffic.inputTokens);
  const batch = stream.batchShare > 0 ? batchRates(model, traffic.inputTokens) : null;
  const batchedRequests = batch ? requests * stream.batchShare : 0;
  const assumptions: string[] = [];
  const warnings: string[] = [];

  if (stream.batchShare > 0 && !batch) {
    warnings.push(`${model.displayName} has no batch price for these requests, so they are priced in real time.`);
  }

  const eligibility = cacheEligibility(model, traffic);
  const cachingApplied = stream.caching && eligibility.eligible;
  if (stream.caching && !eligibility.eligible) warnings.push(eligibility.reason);

  let hitRate: number | null = null;
  if (cachingApplied && eligibility.eligible) {
    const ttl = cacheTtlSeconds(model);
    hitRate = cacheHitRate(ttl.seconds, requests);
    assumptions.push(...eligibility.assumptions, ...standard.assumptions);
    if (ttl.assumed) {
      assumptions.push(`${model.displayName}: no fixed cache lifetime is documented, so ${ttl.seconds} seconds is assumed.`);
    }
  }

  const stacks = model.batchStacksWithCache === true;
  if (batch && cachingApplied && model.batchStacksWithCache === null) {
    assumptions.push(`${model.displayName}: whether batch and cache discounts stack is not documented, so batched requests get no cache discount.`);
  }
  if (batch && cachingApplied && stacks) assumptions.push(...batch.assumptions);

  const realtimeItems = requestItems("", requests - batchedRequests, traffic, standard, hitRate);
  const batchItems = batch
    ? requestItems("batch ", batchedRequests, traffic, batch, cachingApplied && stacks ? hitRate : null)
    : [];
  const storagePerHour = model.cache.storagePerMTokHour;
  const storageItems =
    cachingApplied && model.cache.activation.mode === "opt-in" && storagePerHour !== null
      ? [item("cache storage (one copy, all month)", traffic.inputTokens * traffic.prefixFraction, storagePerHour * HOURS_PER_MONTH)]
      : [];

  const items = [...realtimeItems, ...batchItems, ...storageItems].filter((i) => i.tokens > 0);
  return {
    stream,
    requests,
    batchedRequests,
    cachingApplied,
    hitRate,
    items,
    cost: items.reduce((sum, i) => sum + i.cost, 0),
    assumptions,
    warnings,
  };
};
