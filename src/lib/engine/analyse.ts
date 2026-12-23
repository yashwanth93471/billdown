import type { ModelPricing } from "@/lib/pricing/schema";
import { REQUIREMENT_LABELS, TASK_PHRASES, TIER_LABELS } from "@/lib/workload/labels";
import type { Workload, WorkloadLine } from "@/lib/workload/schema";
import {
  LEVERS,
  applyBatch,
  applyCaching,
  applyRouting,
  chooseDowngrade,
  currentPlan,
  optimiseAfterDowngrade,
  recommendableModels,
  withModel,
  type Lever,
  type OptimisedSteps,
} from "./levers";
import { COMMITTED_DISCOUNT, REPORT_NOTES, STANDALONE_LABEL, pct, usd } from "./messages";
import { findModel, fitsContext, pricePlan, type EngineContext, type PricedPlan } from "./plan";
import type { QualityTier } from "./quality-tiers";

export type LeverAmounts = Readonly<Record<Lever, number>>;

export type ModelOption = {
  modelId: string;
  displayName: string;
  tier: QualityTier;
  optimisedMonthlyCost: number;
  tradeOff: string;
  isCurrent: boolean;
};

export type PricedLine = {
  status: "priced";
  lineId: string;
  name: string;
  currentModelId: string;
  currentModelName: string;
  currentMonthlyCost: number;
  optimisedMonthlyCost: number;
  /** Incremental savings in lever order. They sum to current minus optimised cost. */
  savings: LeverAmounts;
  /** Each lever alone on the current setup. Not additive. */
  standaloneSavings: LeverAmounts;
  standaloneLabel: string;
  committedDiscount: number;
  current: PricedPlan;
  optimised: PricedPlan;
  steps: OptimisedSteps;
  recommendedChange: string;
  reason: string;
  options: readonly ModelOption[];
  assumptions: readonly string[];
  warnings: readonly string[];
};

export type LineResult = PricedLine | { status: "error"; lineId: string; name: string; error: string };

export type Report = {
  date: string;
  lines: readonly LineResult[];
  totals: {
    currentMonthlyCost: number;
    optimisedMonthlyCost: number;
    monthlySavings: number;
    annualSavings: number;
    savingsByLever: LeverAmounts;
    /** Shown separately; never part of the headline savings. */
    committedDiscount: number;
  };
  notes: readonly string[];
};

const unique = (items: readonly string[]): string[] => [...new Set(items)];

const zeroLevers = (): Record<Lever, number> => ({ downgrade: 0, routing: 0, caching: 0, batch: 0 });

const ratedTier = (ctx: EngineContext, modelId: string, line: WorkloadLine): QualityTier | null => {
  const placement = ctx.tiers[modelId]?.[line.taskType];
  return placement?.status === "rated" ? placement.tier : null;
};

const sentenceList = (parts: readonly string[]): string =>
  parts.length <= 1 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;

const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

const tradeOff = (ctx: EngineContext, line: WorkloadLine, candidate: ModelPricing, current: ModelPricing): string => {
  const tier = ratedTier(ctx, candidate.id, line);
  const currentTier = ratedTier(ctx, current.id, line);
  const quality = tier
    ? `${TIER_LABELS[tier]} for ${TASK_PHRASES[line.taskType]}${currentTier && currentTier !== tier ? ` (yours: ${TIER_LABELS[currentTier].toLowerCase()})` : ""}`
    : null;
  const parts = [
    quality,
    candidate.id === current.id ? "your current model" : null,
    candidate.provider !== current.provider ? "different provider: new API key and SDK" : null,
    candidate.batch === null ? "no batch API" : null,
    candidate.cache.activation.mode === "opt-in" ? "caching needs a request change" : null,
    candidate.cache.readPerMTok === null ? "no documented cache price" : null,
  ].filter((p): p is string => p !== null);
  return capitalise(parts.slice(0, 4).join("; "));
};

const lineWarnings = (ctx: EngineContext, line: WorkloadLine, model: ModelPricing): string[] => {
  const tier = ratedTier(ctx, model.id, line);
  return [
    model.lineupRole === "legacy" ? `${model.displayName} is a legacy model: it is priced but never recommended.` : null,
    model.lineupRole !== "legacy" && tier === null
      ? `${model.displayName} has no current benchmark rating for ${TASK_PHRASES[line.taskType]}, so it can be priced but is not recommended for it.`
      : null,
    fitsContext(model, line)
      ? null
      : `Each request (${(line.inputTokens + line.outputTokens).toLocaleString("en-US")} tokens) is larger than ${model.displayName}'s ${model.contextWindowTokens.toLocaleString("en-US")}-token context window. It is priced as entered, and only models that fit are suggested.`,
    line.requestsPerMonth === 0 || line.inputTokens + line.outputTokens === 0
      ? "This line has no requests or no tokens, so it costs $0."
      : null,
    recommendableModels(ctx, line, line.qualityRequirement).length === 0
      ? "No recommendable model fits this request size for this task and quality requirement."
      : null,
  ].filter((w): w is string => w !== null);
};

const describeChange = (ctx: EngineContext, line: WorkloadLine, chosenId: string, steps: OptimisedSteps): string => {
  const name = (id: string) => findModel(ctx, id)?.displayName ?? id;
  const cachingAdded = steps.afterCaching.plan.some((s, i) => s.caching && !steps.afterRouting.plan[i]?.caching);
  const batchAdded = steps.afterBatch.plan.some((s, i) => s.batchShare > (steps.afterCaching.plan[i]?.batchShare ?? 0));
  const parts = [
    chosenId !== line.modelId ? `switch from ${name(line.modelId)} to ${name(chosenId)}` : null,
    steps.routing.targetId ? `send the assumed ${pct(steps.routing.easyShare)} of easy requests to ${name(steps.routing.targetId)}` : null,
    cachingAdded ? "turn on prompt caching" : null,
    batchAdded ? `batch the ${line.canWaitPct}% of requests that can wait` : null,
  ].filter((p): p is string => p !== null);
  return parts.length > 0 ? `${capitalise(sentenceList(parts))}.` : "Keep your current setup.";
};

const describeReason = (
  ctx: EngineContext,
  line: WorkloadLine,
  chosenId: string,
  savings: LeverAmounts,
  current: ModelPricing,
): string => {
  const total = LEVERS.reduce((sum, l) => sum + savings[l], 0);
  if (line.requestsPerMonth === 0 || line.inputTokens + line.outputTokens === 0) {
    return "This line has no traffic, so there is nothing to save.";
  }
  const requirement = REQUIREMENT_LABELS[line.qualityRequirement];
  const task = TASK_PHRASES[line.taskType];
  const chosen = findModel(ctx, chosenId);
  const tier = ratedTier(ctx, chosenId, line);
  if (chosenId !== line.modelId && chosen && tier) {
    return `${chosen.displayName} is rated ${TIER_LABELS[tier].toLowerCase()} for ${task}, which meets "${requirement}", and the full plan saves ${usd(total)} a month.`;
  }
  const otherLevers = LEVERS.filter((l) => l !== "downgrade" && savings[l] > 0);
  if (otherLevers.length > 0) {
    return `No recommendable model is cheaper than ${current.displayName} for ${task} at "${requirement}", so it stays, and ${sentenceList(otherLevers)} save ${usd(total)} a month.`;
  }
  return `No recommendable model is cheaper than ${current.displayName} for ${task} at "${requirement}", and routing, caching and batch would not lower the cost.`;
};

const options = (ctx: EngineContext, line: WorkloadLine, current: ModelPricing): ModelOption[] =>
  recommendableModels(ctx, line, line.qualityRequirement)
    .flatMap((id): ModelOption[] => {
      const model = findModel(ctx, id);
      const tier = ratedTier(ctx, id, line);
      if (!model || !tier) return [];
      const steps = optimiseAfterDowngrade(ctx, line, withModel(currentPlan(line), id));
      return [
        {
          modelId: id,
          displayName: model.displayName,
          tier,
          optimisedMonthlyCost: steps.afterBatch.cost,
          tradeOff: tradeOff(ctx, line, model, current),
          isCurrent: id === line.modelId,
        },
      ];
    })
    .sort((a, b) => a.optimisedMonthlyCost - b.optimisedMonthlyCost)
    .slice(0, 3);

const lineAssumptions = (ctx: EngineContext, line: WorkloadLine, plans: readonly PricedPlan[], steps: OptimisedSteps): string[] => {
  const anyCaching = plans.some((p) => p.streams.some((s) => s.cachingApplied));
  const stackingUnknown = steps.afterBatch.streams
    .filter((s) => s.cachingApplied && line.canWaitPct > 0)
    .map((s) => findModel(ctx, s.stream.modelId))
    .filter((m): m is ModelPricing => m !== null && m.batch !== null && m.batchStacksWithCache === null)
    .map((m) => `${m.displayName}: whether batch and cache discounts stack is not documented, so batched requests get no cache discount.`);
  return [
    ...plans.flatMap((p) => p.streams.flatMap((s) => s.assumptions)),
    ...stackingUnknown,
    steps.routing.targetId ? ctx.routing[line.taskType].reason : null,
    steps.routing.targetId && line.canWaitPct > 0
      ? "Requests that can wait are assumed to be spread evenly between the routed models."
      : null,
    anyCaching
      ? "Cache hit rate = 1 − exp(−cache lifetime ÷ average seconds between requests on that model), over a 30-day month with evenly spread traffic."
      : null,
  ].filter((a): a is string => a !== null);
};

export const analyseLine = (ctx: EngineContext, line: WorkloadLine): LineResult => {
  const model = findModel(ctx, line.modelId);
  if (!model) {
    return { status: "error", lineId: line.id, name: line.name, error: `Unknown model "${line.modelId}". Choose a model from the list.` };
  }
  const current = pricePlan(ctx, line, currentPlan(line));
  const { modelId: chosenId, steps } = chooseDowngrade(ctx, line);

  const savings: Record<Lever, number> = {
    downgrade: current.cost - steps.afterDowngrade.cost,
    routing: steps.afterDowngrade.cost - steps.afterRouting.cost,
    caching: steps.afterRouting.cost - steps.afterCaching.cost,
    batch: steps.afterCaching.cost - steps.afterBatch.cost,
  };
  const standaloneSavings: Record<Lever, number> = {
    downgrade: current.cost - pricePlan(ctx, line, withModel(current.plan, chosenId)).cost,
    routing: current.cost - pricePlan(ctx, line, applyRouting(ctx, line, current.plan).plan).cost,
    caching: current.cost - pricePlan(ctx, line, applyCaching(ctx, line, current.plan)).cost,
    batch: current.cost - pricePlan(ctx, line, applyBatch(ctx, line, current.plan)).cost,
  };
  const plans = [current, steps.afterBatch];
  const currentWarnings = current.streams.flatMap((s) => s.warnings);
  const newWarnings = steps.afterBatch.streams
    .flatMap((s) => s.warnings)
    .filter((w) => !currentWarnings.includes(w))
    .map((w) => `After the change: ${w}`);

  return {
    status: "priced",
    lineId: line.id,
    name: line.name,
    currentModelId: model.id,
    currentModelName: model.displayName,
    currentMonthlyCost: current.cost,
    optimisedMonthlyCost: steps.afterBatch.cost,
    savings,
    standaloneSavings,
    standaloneLabel: STANDALONE_LABEL,
    committedDiscount: steps.afterBatch.cost * COMMITTED_DISCOUNT,
    current,
    optimised: steps.afterBatch,
    steps,
    recommendedChange: describeChange(ctx, line, chosenId, steps),
    reason: describeReason(ctx, line, chosenId, savings, model),
    options: options(ctx, line, model),
    assumptions: unique(lineAssumptions(ctx, line, plans, steps)),
    warnings: unique([...lineWarnings(ctx, line, model), ...currentWarnings, ...newWarnings]),
  };
};

export const analyseWorkload = (ctx: EngineContext, workload: Workload): Report => {
  const lines = workload.lines.map((line) => analyseLine(ctx, line));
  const priced = lines.filter((l): l is PricedLine => l.status === "priced");
  const sum = (pick: (l: PricedLine) => number) => priced.reduce((total, l) => total + pick(l), 0);
  const savingsByLever = zeroLevers();
  for (const lever of LEVERS) savingsByLever[lever] = sum((l) => l.savings[lever]);
  const currentMonthlyCost = sum((l) => l.currentMonthlyCost);
  const optimisedMonthlyCost = sum((l) => l.optimisedMonthlyCost);
  const monthlySavings = currentMonthlyCost - optimisedMonthlyCost;

  return {
    date: ctx.date,
    lines,
    totals: {
      currentMonthlyCost,
      optimisedMonthlyCost,
      monthlySavings,
      annualSavings: monthlySavings * 12,
      savingsByLever,
      committedDiscount: sum((l) => l.committedDiscount),
    },
    notes: Object.values(REPORT_NOTES),
  };
};
