import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/engine/quality-tiers";

export const LIMITS = {
  maxLines: 20,
  maxRequestsPerMonth: 10_000_000_000,
  maxInputTokens: 10_000_000,
  maxOutputTokens: 1_000_000,
  maxNameLength: 60,
} as const;

const wholeNumber = (label: string, max: number) =>
  z
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(0, `${label} can't be negative`)
    .max(max, `${label} can be at most ${max.toLocaleString("en-US")}`);

const percent = (label: string) =>
  z
    .number({ error: `${label} must be a number` })
    .min(0, `${label} can't be below 0%`)
    .max(100, `${label} can't be above 100%`);

/** One workload line. Shared by the form, the API and the engine. Shares are percentages (0–100). */
export const workloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().max(LIMITS.maxNameLength, `Name can be at most ${LIMITS.maxNameLength} characters`),
  modelId: z.string().min(1, "Choose a model"),
  requestsPerMonth: wholeNumber("Requests per month", LIMITS.maxRequestsPerMonth),
  inputTokens: wholeNumber("Input tokens", LIMITS.maxInputTokens),
  outputTokens: wholeNumber("Output tokens", LIMITS.maxOutputTokens),
  taskType: z.enum(TASK_TYPES, { error: "Choose a task type" }),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS, { error: "Choose a quality requirement" }),
  repeatedPrefixPct: percent("Repeated prefix share"),
  canWaitPct: percent("Share that can wait"),
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
});

export const workloadSchema = z.object({
  lines: z
    .array(workloadLineSchema)
    .min(1, "Add at least one workload line")
    .max(LIMITS.maxLines, `A workload can have at most ${LIMITS.maxLines} lines`),
});

export type WorkloadLine = z.infer<typeof workloadLineSchema>;
export type Workload = z.infer<typeof workloadSchema>;
