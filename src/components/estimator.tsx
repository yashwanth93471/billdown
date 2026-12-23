"use client";

import { useEffect, useRef, useState } from "react";
import type { EstimateResponse } from "@/lib/engine/estimate";
import { canAddLine, emptyLine, toDraftLine, validateDraft, type DraftLine } from "@/lib/workload/draft";
import { EXAMPLE_WORKLOADS } from "@/lib/workload/examples";
import { STORAGE_KEY, parseStoredDraft, serialiseDraft } from "@/lib/workload/storage";
import { Results } from "./results";
import { WorkloadLineFields } from "./workload-line-fields";

const readStorage = (): string | null => {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const newId = (): string => `line-${crypto.randomUUID()}`;

const isEstimateResponse = (data: unknown): data is EstimateResponse =>
  typeof data === "object" && data !== null && "report" in data && "arithmetic" in data;

type RequestState = { status: "idle" | "loading" } | { status: "error"; message: string };

const buttonClass =
  "rounded border border-neutral-500 px-3 py-2 text-sm hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-50 dark:hover:bg-neutral-800";

/** Rendered only in the browser, so the saved form can be read on the first render. */
export function Estimator() {
  const [loaded] = useState(() => parseStoredDraft(readStorage()));
  const [lines, setLines] = useState<DraftLine[]>(loaded.lines);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [request, setRequest] = useState<RequestState>({ status: "idle" });
  const [response, setResponse] = useState<EstimateResponse | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialiseDraft(lines));
    } catch {
      // Storage can be full or blocked (private browsing); the form still works without it.
    }
  }, [lines]);

  useEffect(() => {
    if (response) resultsRef.current?.querySelector("h2")?.focus();
  }, [response]);

  const validation = validateDraft(lines);
  const errorsFor = (line: DraftLine) => {
    const all = validation.ok ? {} : (validation.errors[line.id] ?? {});
    return submitted ? all : Object.fromEntries(Object.entries(all).filter(([field]) => touched.has(`${line.id}.${field}`)));
  };
  const errorCount = validation.ok ? 0 : Object.values(validation.errors).reduce((n, e) => n + Object.keys(e).length, 0);

  const updateLine = (updated: DraftLine) => setLines((ls) => ls.map((l) => (l.id === updated.id ? updated : l)));
  const touch = (lineId: string, field: string) => setTouched((t) => new Set(t).add(`${lineId}.${field}`));
  const addLine = () => setLines((ls) => [...ls, emptyLine(newId())]);
  const duplicateLine = (line: DraftLine) =>
    setLines((ls) => ls.flatMap((l) => (l.id === line.id ? [l, { ...line, id: newId(), name: line.name ? `${line.name} (copy)` : "" }] : [l])));
  const removeLine = (id: string) => setLines((ls) => ls.filter((l) => l.id !== id));
  const loadExample = (index: number) => {
    const example = EXAMPLE_WORKLOADS[index];
    if (!example) return;
    setLines(example.workload.lines.map((l) => ({ ...toDraftLine(l), id: newId() })));
    setSubmitted(false);
    setTouched(new Set());
  };

  const calculate = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!validation.ok) {
      const firstLine = lines.find((l) => validation.errors[l.id]);
      const firstField = firstLine && Object.keys(validation.errors[firstLine.id] ?? {})[0];
      if (firstLine && firstField) document.getElementById(`${firstLine.id}-${firstField}`)?.focus();
      return;
    }
    setRequest({ status: "loading" });
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(validation.workload),
      });
      const data: unknown = await res.json();
      if (!res.ok || !isEstimateResponse(data)) throw new Error(`The server returned ${res.status}.`);
      setResponse(data);
      setRequest({ status: "idle" });
    } catch (error) {
      setRequest({ status: "error", message: error instanceof Error ? error.message : "Something went wrong." });
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {loaded.status === "reset" && (
        <p role="status" className="rounded border border-amber-600 p-3 text-sm">
          Your saved form couldn&apos;t be read, so it was reset.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>Try an example:</span>
        {EXAMPLE_WORKLOADS.map((example, i) => (
          <button key={example.title} type="button" onClick={() => loadExample(i)} className={buttonClass} title={example.description}>
            {example.title}
          </button>
        ))}
      </div>

      <form onSubmit={calculate} noValidate className="flex flex-col gap-6" aria-describedby="form-help">
        <p id="form-help" className="text-sm text-neutral-600 dark:text-neutral-400">
          Add one line per job (for example a chat assistant and a nightly batch job). Your answers are saved in this browser only.
        </p>
        {lines.map((line, index) => (
          <fieldset key={line.id} className="flex flex-col gap-4 rounded border border-neutral-300 p-4 dark:border-neutral-700">
            <legend className="px-1 font-semibold">{line.name || `Line ${index + 1}`}</legend>
            <WorkloadLineFields
              line={line}
              index={index}
              errors={errorsFor(line)}
              onChange={updateLine}
              onTouch={(field) => touch(line.id, field)}
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => duplicateLine(line)} disabled={!canAddLine(lines)} className={buttonClass}>
                Duplicate line {index + 1}
              </button>
              <button type="button" onClick={() => removeLine(line.id)} disabled={lines.length === 1} className={buttonClass}>
                Remove line {index + 1}
              </button>
            </div>
          </fieldset>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={addLine} disabled={!canAddLine(lines)} className={buttonClass}>
            Add a line
          </button>
          <button
            type="submit"
            disabled={request.status === "loading"}
            className="rounded bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:opacity-50"
          >
            {request.status === "loading" ? "Calculating…" : "Calculate savings"}
          </button>
        </div>
        <div aria-live="polite" className="text-sm">
          {submitted && errorCount > 0 && (
            <p className="text-red-700 dark:text-red-400">
              Fix {errorCount} {errorCount === 1 ? "field" : "fields"} highlighted above, then calculate again.
            </p>
          )}
          {request.status === "error" && (
            <p className="text-red-700 dark:text-red-400">Couldn&apos;t calculate: {request.message} Please try again.</p>
          )}
        </div>
      </form>

      <div ref={resultsRef}>{response && <Results response={response} />}</div>
    </div>
  );
}
