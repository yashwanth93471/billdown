import type { Workload } from "@/lib/workload/schema";
import type { Report } from "./analyse";
import { explainLine } from "./explain";
import { analyseWorkload, liveContext } from "./index";
import type { IsoDate } from "@/lib/pricing/price-at";

export type EstimateResponse = { report: Report; arithmetic: Readonly<Record<string, readonly string[]>> };

/** The full report plus the hand-checkable arithmetic for every priced line. */
export const estimate = (workload: Workload, date: IsoDate): EstimateResponse => {
  const ctx = liveContext(date);
  const report = analyseWorkload(ctx, workload);
  const arithmetic = Object.fromEntries(
    report.lines.flatMap((line) => (line.status === "priced" ? [[line.lineId, explainLine(ctx, line)]] : [])),
  );
  return { report, arithmetic };
};
