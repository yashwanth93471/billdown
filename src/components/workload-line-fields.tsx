import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/engine/quality-tiers";
import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import { defaultAlreadyCaching, type DraftLine, type FieldErrors } from "@/lib/workload/draft";
import { PROVIDER_LABELS, REQUIREMENT_LABELS, TASK_LABELS } from "@/lib/workload/labels";
import { modelOptionGroups } from "@/lib/workload/model-options";
import { FieldShell, TextField, controlClass } from "./field";

const MODEL_GROUPS = modelOptionGroups();

const INPUT_PRESETS = [
  { label: "Short prompt · 500", value: "500" },
  { label: "Prompt + instructions · 2,000", value: "2000" },
  { label: "RAG with context · 6,000", value: "6000" },
  { label: "Long document · 20,000", value: "20000" },
] as const;

const OUTPUT_PRESETS = [
  { label: "Label · 20", value: "20" },
  { label: "Short answer · 300", value: "300" },
  { label: "Long answer · 1,000", value: "1000" },
  { label: "Code or report · 2,000", value: "2000" },
] as const;

const REQUIREMENT_HELP: Record<(typeof QUALITY_REQUIREMENTS)[number], string> = {
  "must-stay-frontier": "Only frontier-tier models for this task. Never routed to a smaller model.",
  "good-enough": "Frontier or strong models (efficient ones too for classification).",
  "cheapest-that-works": "Any rated tier, except efficient for code generation and agentic work.",
};

const cachingExplanation = (modelId: string): string => {
  const model = MODEL_CATALOG.find((m) => m.id === modelId);
  if (!model) return "Choose a model to see whether its provider caches automatically.";
  const provider = PROVIDER_LABELS[model.provider];
  switch (model.cache.activation.mode) {
    case "automatic":
      return `On by default: ${provider} caches repeated prefixes automatically, so you are probably already paying the cached price. Untick it if you have turned caching off.`;
    case "opt-in":
      return `Off by default: ${provider} only caches when your requests ask for it (for example with cache_control). Tick it if your code already does.`;
    default:
      return `Off by default: ${provider}'s docs don't say whether caching happens automatically. Tick it if you know you're getting cached prices.`;
  }
};

type Props = {
  line: DraftLine;
  index: number;
  errors: FieldErrors;
  onChange: (line: DraftLine) => void;
  onTouch: (field: keyof DraftLine) => void;
};

export function WorkloadLineFields({ line, index, errors, onChange, onTouch }: Props) {
  const id = (field: keyof DraftLine) => `${line.id}-${field}`;
  const set = <K extends keyof DraftLine>(field: K, value: DraftLine[K]) => onChange({ ...line, [field]: value });
  const text = (field: "name" | "requestsPerMonth" | "inputTokens" | "outputTokens" | "repeatedPrefixPct" | "canWaitPct") => ({
    id: id(field),
    value: line[field],
    onChange: (value: string) => set(field, value),
    onBlur: () => onTouch(field),
    error: errors[field],
  });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField {...text("name")} label={`Line ${index + 1} name (optional)`} placeholder="e.g. Support bot" />

      <FieldShell id={id("modelId")} label="Current model" error={errors.modelId} helper="Grouped by provider. Legacy models can be priced but are never recommended.">
        {(describedBy) => (
          <select
            id={id("modelId")}
            value={line.modelId}
            onChange={(e) => onChange({ ...line, modelId: e.target.value, alreadyCaching: defaultAlreadyCaching(e.target.value) })}
            onBlur={() => onTouch("modelId")}
            aria-invalid={errors.modelId ? true : undefined}
            aria-describedby={describedBy}
            className={controlClass(Boolean(errors.modelId))}
          >
            <option value="">Choose a model</option>
            {MODEL_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        )}
      </FieldShell>

      <TextField {...text("requestsPerMonth")} label="Requests per month" inputMode="numeric" placeholder="e.g. 40,000" helper="API calls a month on this model for this job." />

      <FieldShell id={id("taskType")} label="Task type" error={errors.taskType}>
        {(describedBy) => (
          <select
            id={id("taskType")}
            value={line.taskType}
            onChange={(e) => set("taskType", e.target.value as DraftLine["taskType"])}
            aria-describedby={describedBy}
            className={controlClass(Boolean(errors.taskType))}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_LABELS[t]}
              </option>
            ))}
          </select>
        )}
      </FieldShell>

      <TextField
        {...text("inputTokens")}
        label="Average input tokens per request"
        inputMode="numeric"
        suffix="tokens"
        presets={INPUT_PRESETS}
        helper="Everything you send: system prompt, history, retrieved context and the user message. Roughly 1,000 tokens ≈ 750 English words. Presets are rough starting points."
      />
      <TextField
        {...text("outputTokens")}
        label="Average output tokens per request"
        inputMode="numeric"
        suffix="tokens"
        presets={OUTPUT_PRESETS}
        helper="Include reasoning (thinking) tokens: they are billed as output."
      />

      <fieldset className="flex flex-col gap-1 sm:col-span-2">
        <legend className="text-sm font-medium">Quality requirement</legend>
        {QUALITY_REQUIREMENTS.map((r) => (
          <label key={r} className="flex items-start gap-2 text-sm">
            <input
              type="radio"
              name={id("qualityRequirement")}
              value={r}
              checked={line.qualityRequirement === r}
              onChange={() => set("qualityRequirement", r)}
              className="mt-1"
            />
            <span>
              <span className="font-medium">{REQUIREMENT_LABELS[r]}</span>
              <span className="block text-xs text-neutral-600 dark:text-neutral-400">{REQUIREMENT_HELP[r]}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <TextField
        {...text("repeatedPrefixPct")}
        label="Share of input that is a repeated prefix"
        inputMode="decimal"
        suffix="%"
        helper="The part of each prompt that's identical across requests and comes first, such as the system prompt or shared context. Used for caching."
      />
      <TextField
        {...text("canWaitPct")}
        label="Share of requests that can wait up to 24 hours"
        inputMode="decimal"
        suffix="%"
        helper="Nightly jobs, back-fills and anything nobody is waiting on. Used for batch pricing."
      />

      <div className="flex flex-col gap-1">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={line.alreadyCaching}
            onChange={(e) => set("alreadyCaching", e.target.checked)}
            aria-describedby={`${id("alreadyCaching")}-help`}
          />
          Already using prompt caching
        </label>
        <p id={`${id("alreadyCaching")}-help`} className="text-xs text-neutral-600 dark:text-neutral-400">
          {cachingExplanation(line.modelId)} It counts in your current cost, not as a new saving.
        </p>
      </div>
      <div className="flex flex-col gap-1">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={line.alreadyBatching}
            onChange={(e) => set("alreadyBatching", e.target.checked)}
            aria-describedby={`${id("alreadyBatching")}-help`}
          />
          Already using the batch API
        </label>
        <p id={`${id("alreadyBatching")}-help`} className="text-xs text-neutral-600 dark:text-neutral-400">
          Tick if the share that can wait already goes through the batch API. It counts in your current cost, not as a new saving.
        </p>
      </div>
    </div>
  );
}
