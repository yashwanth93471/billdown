import type { IsoDate } from "@/lib/pricing/price-at";
import { priceAt } from "@/lib/pricing/price-at";
import type { ModelPricing } from "@/lib/pricing/schema";
import type { WorkloadLine } from "@/lib/workload/schema";
import type { ModelTiers, TaskType } from "./quality-tiers";
import type { RoutingAssumption } from "./routing-assumptions";
import { priceStream, type Stream, type StreamCost, type Traffic } from "./stream-cost";

export type EngineContext = {
  date: IsoDate;
  catalog: readonly ModelPricing[];
  tiers: Readonly<Record<string, ModelTiers>>;
  routing: Readonly<Record<TaskType, RoutingAssumption>>;
};

/** A complete way of serving one line: which models take which share, with which levers on. */
export type Plan = readonly Stream[];

export type PricedPlan = { plan: Plan; cost: number; streams: readonly StreamCost[] };

export const findModel = (ctx: EngineContext, id: string): ModelPricing | null => {
  const model = ctx.catalog.find((m) => m.id === id);
  return model ? priceAt(model, ctx.date) : null;
};

export const trafficOf = (line: WorkloadLine): Traffic => ({
  requestsPerMonth: line.requestsPerMonth,
  inputTokens: line.inputTokens,
  outputTokens: line.outputTokens,
  prefixFraction: line.repeatedPrefixPct / 100,
});

/** Prices every stream of a plan. A plan only refers to models that exist in the context's catalog. */
export const pricePlan = (ctx: EngineContext, line: WorkloadLine, plan: Plan): PricedPlan => {
  const traffic = trafficOf(line);
  const streams = plan.map((stream) => {
    const model = findModel(ctx, stream.modelId);
    if (!model) throw new Error(`plan refers to unknown model ${stream.modelId}`);
    return priceStream(model, traffic, stream);
  });
  return { plan, cost: streams.reduce((sum, s) => sum + s.cost, 0), streams };
};

export const fitsContext = (model: ModelPricing, line: WorkloadLine): boolean =>
  line.inputTokens + line.outputTokens <= model.contextWindowTokens;
