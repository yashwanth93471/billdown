import type { WorkloadLine } from "@/lib/workload/schema";
import { isRecommendable } from "./quality-tiers";
import { findModel, fitsContext, pricePlan, type EngineContext, type Plan, type PricedPlan } from "./plan";
import type { Stream } from "./stream-cost";

/** The order levers are applied in. Each lever changes the plan; its saving is the drop in total cost. */
export const LEVERS = ["downgrade", "routing", "caching", "batch"] as const;
export type Lever = (typeof LEVERS)[number];

/** What the user runs today. "Already caching" and "already batching" are part of it and stay on. */
export const currentPlan = (line: WorkloadLine): Plan => [
  {
    modelId: line.modelId,
    requestShare: 1,
    caching: line.alreadyCaching,
    batchShare: line.alreadyBatching ? line.canWaitPct / 100 : 0,
  },
];

export const withModel = (plan: Plan, modelId: string): Plan => plan.map((s) => ({ ...s, modelId }));

const streamCost = (ctx: EngineContext, line: WorkloadLine, stream: Stream): number =>
  pricePlan(ctx, line, [stream]).cost;

/** Keeps a change to one stream only if it lowers that stream's cost. */
const improveEachStream = (
  ctx: EngineContext,
  line: WorkloadLine,
  plan: Plan,
  change: (s: Stream) => Stream,
): Plan =>
  plan.map((stream) => {
    const changed = change(stream);
    return streamCost(ctx, line, changed) < streamCost(ctx, line, stream) ? changed : stream;
  });

/** Model ids recommendable for the line's task under `requirement` whose context window fits the request. */
export const recommendableModels = (
  ctx: EngineContext,
  line: WorkloadLine,
  requirement: WorkloadLine["qualityRequirement"],
): string[] =>
  ctx.catalog
    .filter((m) => isRecommendable(m, line.taskType, requirement, ctx.tiers))
    .filter((m) => {
      const priced = findModel(ctx, m.id);
      return priced !== null && fitsContext(priced, line);
    })
    .map((m) => m.id);

export type RoutingChoice = { plan: Plan; targetId: string | null; easyShare: number };

/** Sends the assumed easy share to the cheapest model that works for the task, if that lowers the cost. */
export const applyRouting = (ctx: EngineContext, line: WorkloadLine, plan: Plan): RoutingChoice => {
  const easyShare = ctx.routing[line.taskType].easySharePct / 100;
  const main = plan[0];
  const unchanged = { plan, targetId: null, easyShare };
  if (!main || plan.length !== 1 || line.qualityRequirement === "must-stay-frontier" || easyShare <= 0) {
    return unchanged;
  }
  const routed = recommendableModels(ctx, line, "cheapest-that-works")
    .filter((id) => id !== main.modelId)
    .map((targetId): RoutingChoice => ({
      targetId,
      easyShare,
      plan: [
        { ...main, requestShare: main.requestShare * (1 - easyShare) },
        { ...main, modelId: targetId, requestShare: main.requestShare * easyShare },
      ],
    }))
    .map((choice) => ({ choice, cost: pricePlan(ctx, line, choice.plan).cost }))
    .sort((a, b) => a.cost - b.cost)[0];
  return routed && routed.cost < pricePlan(ctx, line, plan).cost ? routed.choice : unchanged;
};

export const applyCaching = (ctx: EngineContext, line: WorkloadLine, plan: Plan): Plan =>
  improveEachStream(ctx, line, plan, (s) => ({ ...s, caching: true }));

/** Batches the share that can wait. Where batch and cache don't stack, this keeps whichever is cheaper. */
export const applyBatch = (ctx: EngineContext, line: WorkloadLine, plan: Plan): Plan =>
  improveEachStream(ctx, line, plan, (s) => ({ ...s, batchShare: Math.max(s.batchShare, line.canWaitPct / 100) }));

export type OptimisedSteps = {
  afterDowngrade: PricedPlan;
  afterRouting: PricedPlan;
  afterCaching: PricedPlan;
  afterBatch: PricedPlan;
  routing: RoutingChoice;
};

/** Levers 2–4 applied in order to a plan that already has its step-1 model. */
export const optimiseAfterDowngrade = (ctx: EngineContext, line: WorkloadLine, downgraded: Plan): OptimisedSteps => {
  const routing = applyRouting(ctx, line, downgraded);
  const cached = applyCaching(ctx, line, routing.plan);
  const batched = applyBatch(ctx, line, cached);
  return {
    afterDowngrade: pricePlan(ctx, line, downgraded),
    afterRouting: pricePlan(ctx, line, routing.plan),
    afterCaching: pricePlan(ctx, line, cached),
    afterBatch: pricePlan(ctx, line, batched),
    routing,
  };
};

export type DowngradeChoice = { modelId: string; steps: OptimisedSteps };

/**
 * Step 1. Candidates are recommendable models that fit the context window and cost no more than the
 * current model at this step. The one with the lowest fully optimised cost wins; the current model
 * wins ties, so a switch is only recommended when it saves money.
 */
export const chooseDowngrade = (ctx: EngineContext, line: WorkloadLine): DowngradeChoice => {
  const current = currentPlan(line);
  const currentCost = pricePlan(ctx, line, current).cost;
  const keep: DowngradeChoice = { modelId: line.modelId, steps: optimiseAfterDowngrade(ctx, line, current) };
  return recommendableModels(ctx, line, line.qualityRequirement)
    .filter((id) => id !== line.modelId)
    .map((id) => withModel(current, id))
    .filter((plan) => pricePlan(ctx, line, plan).cost <= currentCost)
    .map((plan): DowngradeChoice => ({ modelId: plan[0]?.modelId ?? line.modelId, steps: optimiseAfterDowngrade(ctx, line, plan) }))
    .reduce((best, c) => (c.steps.afterBatch.cost < best.steps.afterBatch.cost ? c : best), keep);
};
