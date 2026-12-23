import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/engine/quality-tiers";
import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import { LIMITS, workloadLineSchema, type Workload, type WorkloadLine } from "./schema";

export const NUMERIC_FIELDS = ["requestsPerMonth", "inputTokens", "outputTokens", "repeatedPrefixPct", "canWaitPct"] as const;
type NumericField = (typeof NUMERIC_FIELDS)[number];

/** What the form edits: the same fields as a workload line, with numbers kept as the text the user typed. */
export const draftLineSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().max(200),
  modelId: z.string().max(100),
  requestsPerMonth: z.string().max(40),
  inputTokens: z.string().max(40),
  outputTokens: z.string().max(40),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixPct: z.string().max(40),
  canWaitPct: z.string().max(40),
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
});

export type DraftLine = z.infer<typeof draftLineSchema>;
export type FieldErrors = Partial<Record<keyof WorkloadLine, string>>;

/** Caching starts on only where the provider documents it as automatic. */
export const defaultAlreadyCaching = (modelId: string): boolean =>
  MODEL_CATALOG.find((m) => m.id === modelId)?.cache.activation.mode === "automatic";

export const emptyLine = (id: string): DraftLine => ({
  id,
  name: "",
  modelId: "",
  requestsPerMonth: "",
  inputTokens: "",
  outputTokens: "",
  taskType: "chat",
  qualityRequirement: "good-enough",
  repeatedPrefixPct: "0",
  canWaitPct: "0",
  alreadyCaching: false,
  alreadyBatching: false,
});

export const toDraftLine = (line: WorkloadLine): DraftLine => ({
  ...line,
  requestsPerMonth: String(line.requestsPerMonth),
  inputTokens: String(line.inputTokens),
  outputTokens: String(line.outputTokens),
  repeatedPrefixPct: String(line.repeatedPrefixPct),
  canWaitPct: String(line.canWaitPct),
});

/** Accepts "40,000", "40 000" and "40_000". An empty field is not a number. */
export const parseNumber = (text: string): number => {
  const cleaned = text.replace(/[,_\s]/g, "");
  return cleaned === "" ? Number.NaN : Number(cleaned);
};

export type LineValidation = { ok: true; line: WorkloadLine } | { ok: false; errors: FieldErrors };

export const validateLine = (draft: DraftLine): LineValidation => {
  const numbers = Object.fromEntries(NUMERIC_FIELDS.map((f) => [f, parseNumber(draft[f])])) as Record<NumericField, number>;
  const result = workloadLineSchema.safeParse({ ...draft, ...numbers });
  if (result.success) return { ok: true, line: result.data };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && field in draft && !(field in errors)) {
      errors[field as keyof WorkloadLine] = issue.message;
    }
  }
  return { ok: false, errors };
};

export type WorkloadValidation =
  | { ok: true; workload: Workload }
  | { ok: false; errors: Readonly<Record<string, FieldErrors>> };

export const validateDraft = (lines: readonly DraftLine[]): WorkloadValidation => {
  const results = lines.map((line) => ({ id: line.id, result: validateLine(line) }));
  const errors = Object.fromEntries(
    results.flatMap(({ id, result }) => (result.ok ? [] : [[id, result.errors] as const])),
  );
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, workload: { lines: results.flatMap(({ result }) => (result.ok ? [result.line] : [])) } };
};

export const canAddLine = (lines: readonly DraftLine[]): boolean => lines.length < LIMITS.maxLines;
