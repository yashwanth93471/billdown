import type { EstimateResponse } from "@/lib/engine/estimate";
import { LEVERS } from "@/lib/engine/levers";
import { usd } from "@/lib/engine/messages";
import { TIER_LABELS } from "@/lib/workload/labels";

const LEVER_LABELS = { downgrade: "Model downgrade", routing: "Routing", caching: "Prompt caching", batch: "Batch" } as const;

export function Results({ response }: { response: EstimateResponse }) {
  const { report, arithmetic } = response;
  const { totals } = report;
  return (
    <section aria-labelledby="results-heading" className="flex flex-col gap-6">
      <h2 id="results-heading" className="text-2xl font-bold" tabIndex={-1}>
        Your estimate
      </h2>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">Priced at list prices on {report.date}.</p>

      <dl className="grid gap-4 sm:grid-cols-3">
        <div>
          <dt className="text-sm">Current monthly spend</dt>
          <dd className="text-3xl font-bold">{usd(totals.currentMonthlyCost)}</dd>
        </div>
        <div>
          <dt className="text-sm">Optimised monthly spend</dt>
          <dd className="text-3xl font-bold">{usd(totals.optimisedMonthlyCost)}</dd>
        </div>
        <div>
          <dt className="text-sm">Annual savings</dt>
          <dd className="text-3xl font-bold text-emerald-700 dark:text-emerald-400">{usd(totals.annualSavings)}</dd>
        </div>
      </dl>

      <div>
        <h3 className="font-semibold">Monthly savings by lever, in the order applied</h3>
        <ul className="text-sm">
          {LEVERS.map((l) => (
            <li key={l}>
              {LEVER_LABELS[l]}: {usd(totals.savingsByLever[l])}
            </li>
          ))}
          <li className="font-semibold">Total: {usd(totals.monthlySavings)} a month</li>
        </ul>
        <p className="mt-2 text-sm">
          Separately, committed capacity through Meterline could take about {usd(totals.committedDiscount)} a month off the
          optimised spend (an assumed flat 20%). It is not included above.
        </p>
      </div>

      {report.lines.map((line) =>
        line.status === "error" ? (
          <article key={line.lineId} className="rounded border border-red-700 p-4">
            <h3 className="font-semibold">{line.name || "Workload line"}</h3>
            <p role="alert">{line.error}</p>
          </article>
        ) : (
          <article key={line.lineId} className="flex flex-col gap-3 rounded border border-neutral-300 p-4 dark:border-neutral-700">
            <h3 className="text-lg font-semibold">{line.name || line.currentModelName}</h3>
            <p>
              {line.currentModelName}: {usd(line.currentMonthlyCost)} a month → {usd(line.optimisedMonthlyCost)} a month (saves{" "}
              {usd(line.currentMonthlyCost - line.optimisedMonthlyCost)})
            </p>
            <p>
              <span className="font-medium">Recommended:</span> {line.recommendedChange}
            </p>
            <p>
              <span className="font-medium">Why:</span> {line.reason}
            </p>

            <table className="w-full text-left text-sm">
              <caption className="text-left font-medium">Savings by lever (incremental, adds up to the total)</caption>
              <thead>
                <tr>
                  <th scope="col">Lever</th>
                  <th scope="col">Incremental</th>
                  <th scope="col">On its own (not additive)</th>
                </tr>
              </thead>
              <tbody>
                {LEVERS.map((l) => (
                  <tr key={l}>
                    <th scope="row" className="font-normal">
                      {LEVER_LABELS[l]}
                    </th>
                    <td>{usd(line.savings[l])}</td>
                    <td>{usd(line.standaloneSavings[l])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-xs">{line.standaloneLabel}</p>

            {line.options.length > 0 && (
              <table className="w-full text-left text-sm">
                <caption className="text-left font-medium">Top model options for this line</caption>
                <thead>
                  <tr>
                    <th scope="col">Model</th>
                    <th scope="col">Optimised monthly cost</th>
                    <th scope="col">Quality tier</th>
                    <th scope="col">Trade-off</th>
                  </tr>
                </thead>
                <tbody>
                  {line.options.map((o) => (
                    <tr key={o.modelId}>
                      <th scope="row" className="font-normal">
                        {o.displayName}
                      </th>
                      <td>{usd(o.optimisedMonthlyCost)}</td>
                      <td>{TIER_LABELS[o.tier]}</td>
                      <td>{o.tradeOff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {line.warnings.length > 0 && (
              <div>
                <h4 className="font-medium">Warnings</h4>
                <ul className="list-disc pl-5 text-sm">
                  {line.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
            {line.assumptions.length > 0 && (
              <div>
                <h4 className="font-medium">Assumptions</h4>
                <ul className="list-disc pl-5 text-sm">
                  {line.assumptions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            )}
            <details>
              <summary className="cursor-pointer text-sm font-medium">Show the arithmetic</summary>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs">{(arithmetic[line.lineId] ?? []).join("\n")}</pre>
            </details>
          </article>
        ),
      )}

      <div>
        <h3 className="font-semibold">Before you act on this</h3>
        <ul className="list-disc pl-5 text-sm">
          {report.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
