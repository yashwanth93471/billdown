import { it } from "vitest";
import { explainLine } from "@/lib/engine/explain";
import { analyseWorkload, liveContext } from "@/lib/engine";
import { usd } from "@/lib/engine/messages";
import { EXAMPLE_WORKLOADS } from "@/lib/workload/examples";

const DATE = process.env.PRICE_DATE ?? "2026-12-23";

it(`prints the example workloads at live prices on ${DATE}`, () => {
  const ctx = liveContext(DATE);
  const out: string[] = [];
  for (const example of EXAMPLE_WORKLOADS) {
    const report = analyseWorkload(ctx, example.workload);
    out.push("", `=== ${example.title} ===`, example.description);
    for (const line of report.lines) {
      if (line.status !== "priced") {
        out.push(`${line.name}: ${line.error}`);
        continue;
      }
      out.push("", `--- ${line.name} (${line.currentModelName}) ---`, ...explainLine(ctx, line));
      out.push(`Recommended: ${line.recommendedChange}`, `Reason: ${line.reason}`);
      out.push(...line.options.map((o, i) => `Option ${i + 1}: ${o.displayName} — ${usd(o.optimisedMonthlyCost)} — ${o.tier} — ${o.tradeOff}`));
      out.push(...line.assumptions.map((a) => `Assumption: ${a}`), ...line.warnings.map((w) => `Warning: ${w}`));
    }
    const t = report.totals;
    out.push("", `TOTAL: current ${usd(t.currentMonthlyCost)} → optimised ${usd(t.optimisedMonthlyCost)}; saves ${usd(t.monthlySavings)}/month, ${usd(t.annualSavings)}/year; committed capacity (separate) ${usd(t.committedDiscount)}`);
  }
  console.log(out.join("\n"));
});
