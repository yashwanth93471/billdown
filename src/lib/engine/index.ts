import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import type { IsoDate } from "@/lib/pricing/price-at";
import type { EngineContext } from "./plan";
import { MODEL_TIERS } from "./quality-tiers";
import { ROUTING_ASSUMPTIONS } from "./routing-assumptions";

export { analyseLine, analyseWorkload } from "./analyse";
export type { LineResult, ModelOption, PricedLine, Report } from "./analyse";
export type { EngineContext } from "./plan";

/** The live catalog, tiers and routing assumptions, priced as of `date`. */
export const liveContext = (date: IsoDate): EngineContext => ({
  date,
  catalog: MODEL_CATALOG,
  tiers: MODEL_TIERS,
  routing: ROUTING_ASSUMPTIONS,
});
