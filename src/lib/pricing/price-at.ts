import { z } from "zod";
import type { ModelPricing } from "./schema";

export const isoDateSchema = z.iso.date();

/** A calendar date as "YYYY-MM-DD". ISO dates compare correctly as strings. */
export type IsoDate = z.infer<typeof isoDateSchema>;

/** The model's prices on `date`: every price change effective on or before that day, applied in order. */
export const priceAt = (model: ModelPricing, date: IsoDate): ModelPricing =>
  model.priceChanges
    .filter((change) => change.effectiveFrom <= date)
    .reduce<ModelPricing>((priced, change) => ({ ...priced, ...change.set }), model);
