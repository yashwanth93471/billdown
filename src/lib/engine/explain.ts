import type { PricedLine } from "./analyse";
import { LEVERS } from "./levers";
import { usd } from "./messages";
import { findModel, type EngineContext, type PricedPlan } from "./plan";
import { cacheTtlSeconds } from "./rates";
import { SECONDS_PER_MONTH } from "./stream-cost";

const num = (n: number, digits = 0): string =>
  n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

const price = (perMTok: number): string => `$${perMTok.toLocaleString("en-US", { maximumFractionDigits: 6 })}`;

/** The arithmetic behind a plan's cost, one line per priced item, so a reader can check it by hand. */
export const explainPlan = (ctx: EngineContext, priced: PricedPlan): string[] =>
  priced.streams.flatMap((s) => {
    const model = findModel(ctx, s.stream.modelId);
    const name = model?.displayName ?? s.stream.modelId;
    const header = `${name}: ${num(s.stream.requestShare * 100)}% of requests = ${num(s.requests)} requests/month` +
      (s.batchedRequests > 0 ? `, ${num(s.batchedRequests)} of them batched` : "");
    const hit =
      s.hitRate !== null && model
        ? [`  cache hit rate = 1 − e^(−${num(cacheTtlSeconds(model).seconds)} s ÷ ${num(SECONDS_PER_MONTH / s.requests, 2)} s between requests) = ${num(s.hitRate, 6)}`]
        : [];
    const items = s.items.map((i) => `  ${i.label}: ${num(i.tokens)} tokens × ${price(i.perMTok)}/1M = ${usd(i.cost)} (${num(i.cost, 6)})`);
    return [header, ...hit, ...items, `  stream total: ${usd(s.cost)}`];
  });

export const explainLine = (ctx: EngineContext, line: PricedLine): string[] => [
  `Current: ${usd(line.currentMonthlyCost)} a month`,
  ...explainPlan(ctx, line.current),
  `Optimised: ${usd(line.optimisedMonthlyCost)} a month`,
  ...explainPlan(ctx, line.optimised),
  `Savings in lever order: ${LEVERS.map((l) => `${l} ${usd(line.savings[l])}`).join(" + ")} = ${usd(line.currentMonthlyCost - line.optimisedMonthlyCost)}`,
  `Standalone (not additive): ${LEVERS.map((l) => `${l} ${usd(line.standaloneSavings[l])}`).join(", ")}`,
  `Committed capacity (separate, assumed 20% of optimised): ${usd(line.committedDiscount)}`,
];
