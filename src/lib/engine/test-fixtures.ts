import type { ModelPricing } from "@/lib/pricing/schema";
import type { WorkloadLine } from "@/lib/workload/schema";
import type { EngineContext } from "./plan";
import { TASK_TYPES, type ModelTiers, type QualityTier, type TaskType } from "./quality-tiers";
import type { RoutingAssumption } from "./routing-assumptions";

/** Fixed, round fixture prices so every expected value in the engine tests can be worked out by hand. */
const base = (id: string, input: number, output: number): ModelPricing => ({
  id,
  displayName: id,
  provider: "openai",
  weightsBy: "fixture",
  lineupRole: "mid",
  inputPerMTok: input,
  outputPerMTok: output,
  cache: {
    activation: { mode: "automatic", evidence: "fixture", source: "https://example.com/cache" },
    readPerMTok: input / 10,
    writeBilling: "input-rate",
    writes: [],
    storagePerMTokHour: null,
    minTokens: 1000,
    defaultTtlSeconds: 3600,
    ttlNote: null,
  },
  batch: { inputPerMTok: input / 2, outputPerMTok: output / 2, cacheReadPerMTok: input / 20, cacheWritePerMTok: null, basis: "listed" },
  batchStacksWithCache: true,
  longContext: null,
  offPeak: null,
  contextWindowTokens: 200_000,
  priceChanges: [],
  sources: { pricing: "https://example.com/p", model: "https://example.com/m", caching: null, batch: null },
  checkedAt: "2026-12-23",
  notes: [],
});

export const FIXTURE_CATALOG: readonly ModelPricing[] = [
  {
    ...base("big", 10, 50),
    provider: "anthropic",
    lineupRole: "flagship",
    cache: {
      ...base("big", 10, 50).cache,
      activation: { mode: "opt-in", evidence: "fixture", source: "https://example.com/cache" },
      readPerMTok: 1,
      writeBilling: "listed",
      writes: [{ ttl: "5m", ttlSeconds: 300, perMTok: 12.5 }],
      defaultTtlSeconds: 300,
    },
    batch: { inputPerMTok: 5, outputPerMTok: 25, cacheReadPerMTok: null, cacheWritePerMTok: null, basis: "listed" },
  },
  { ...base("frontier-cheap", 3, 15), provider: "google" },
  base("mid", 2, 10),
  {
    ...base("nostack", 1, 4),
    batchStacksWithCache: false,
    batch: { inputPerMTok: 0.5, outputPerMTok: 2, cacheReadPerMTok: null, cacheWritePerMTok: null, basis: "listed" },
  },
  {
    ...base("nullstack", 1.2, 4.8),
    batchStacksWithCache: null,
    batch: { inputPerMTok: 0.6, outputPerMTok: 2.4, cacheReadPerMTok: null, cacheWritePerMTok: null, basis: "listed" },
  },
  { ...base("small", 0.5, 2), lineupRole: "small", batch: null, batchStacksWithCache: null },
  { ...base("legacy-cheap", 0.1, 0.1), lineupRole: "legacy" },
  { ...base("unrated-cheap", 0.05, 0.05), lineupRole: "small" },
  {
    ...base("long", 1, 5),
    cache: { ...base("long", 1, 5).cache, readPerMTok: 0.15 },
    contextWindowTokens: 1_000_000,
    longContext: {
      thresholdInputTokens: 100_000,
      inputPerMTok: 2,
      outputPerMTok: 10,
      cacheReadPerMTok: 0.2,
      cacheWrites: [],
      batchInputPerMTok: 1,
      batchOutputPerMTok: 5,
    },
  },
];

const rated = (tier: QualityTier) => ({ status: "rated" as const, tier, evidence: "fixture", sourceUrl: "https://example.com/b", judgmentCall: null });

const everyTask = (tier: QualityTier | null, overrides: Partial<ModelTiers> = {}): ModelTiers => ({
  ...(Object.fromEntries(
    TASK_TYPES.map((t) => [t, tier ? rated(tier) : { status: "unrated" as const, reason: "fixture" }]),
  ) as ModelTiers),
  ...overrides,
});

export const FIXTURE_TIERS: Readonly<Record<string, ModelTiers>> = {
  big: everyTask("frontier"),
  "frontier-cheap": everyTask("frontier"),
  mid: everyTask("strong"),
  nostack: everyTask("strong"),
  nullstack: everyTask("strong"),
  small: everyTask("efficient"),
  "unrated-cheap": everyTask(null),
  long: everyTask("strong"),
};

const routing = (pct: number): Readonly<Record<TaskType, RoutingAssumption>> =>
  Object.fromEntries(TASK_TYPES.map((t) => [t, { easySharePct: pct, reason: `fixture: ${pct}% easy` }])) as Record<
    TaskType,
    RoutingAssumption
  >;

export const fixtureContext = (easySharePct = 0): EngineContext => ({
  date: "2026-12-23",
  catalog: FIXTURE_CATALOG,
  tiers: FIXTURE_TIERS,
  routing: routing(easySharePct),
});

export const line = (overrides: Partial<WorkloadLine> = {}): WorkloadLine => ({
  id: "l1",
  name: "fixture line",
  modelId: "big",
  requestsPerMonth: 1000,
  inputTokens: 1000,
  outputTokens: 100,
  taskType: "chat",
  qualityRequirement: "must-stay-frontier",
  repeatedPrefixPct: 0,
  canWaitPct: 0,
  alreadyCaching: false,
  alreadyBatching: false,
  ...overrides,
});
