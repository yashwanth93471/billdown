export const TASK_TYPES = [
  "chat",
  "classification-extraction",
  "summarisation",
  "code-generation",
  "rag-qa",
  "agentic",
] as const;

export const QUALITY_TIERS = ["frontier", "strong", "efficient"] as const;

export const QUALITY_REQUIREMENTS = [
  "must-stay-frontier",
  "good-enough",
  "cheapest-that-works",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];
export type QualityTier = (typeof QUALITY_TIERS)[number];
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export type TierPlacement = {
  tier: QualityTier;
  evidence: string;
  sourceUrl: string;
  /** Set when the placement is not a direct reading of the task's benchmark threshold. */
  judgmentCall: string | null;
};

export type ModelTiers = Record<TaskType, TierPlacement>;

const SRC = {
  aaIndex: "https://artificialanalysis.ai/leaderboards/models",
  arena: "https://arena.ai/leaderboard/text",
  vectara: "https://github.com/vectara/hallucination-leaderboard",
  vibeCode: "https://www.vals.ai/benchmarks/vibe-code-v1-1-1",
  terminalBench: "https://www.vals.ai/benchmarks/terminal-bench-4-1",
  anthropicModels: "https://platform.claude.com/docs/en/about-claude/models/overview",
};

const NO_INDEX = "No Artificial Analysis Intelligence Index score is published; placed in the lowest tier for lack of evidence.";
const NOT_ON_VIBE_CODE = "Not on Vals Vibe Code Bench v1.1.1; placed in the lowest tier for lack of current evidence.";
const NOT_ON_TERMINAL_BENCH = "Not on Vals Terminal-Bench 4.1; placed in the lowest tier for lack of current evidence.";

const place = (
  tier: QualityTier,
  evidence: string,
  sourceUrl: string,
  judgmentCall: string | null = null,
): TierPlacement => ({ tier, evidence, sourceUrl, judgmentCall });

const indexPlacement = (tier: QualityTier, score: number | null): TierPlacement =>
  score === null
    ? place("efficient", "AA Intelligence Index: not listed", SRC.aaIndex, NO_INDEX)
    : place(tier, `AA Intelligence Index ${score}`, SRC.aaIndex);

const vibeCode = (tier: QualityTier, score: number | null, rank?: number): TierPlacement =>
  score === null
    ? place("efficient", "Vals Vibe Code Bench v1.1.1: not listed", SRC.vibeCode, NOT_ON_VIBE_CODE)
    : place(tier, `Vals Vibe Code Bench v1.1.1: ${score}% (#${rank} of 62)`, SRC.vibeCode);

const terminalBench = (tier: QualityTier, score: number | null, rank?: number): TierPlacement =>
  score === null
    ? place("efficient", "Vals Terminal-Bench 4.1: not listed", SRC.terminalBench, NOT_ON_TERMINAL_BENCH)
    : place(tier, `Vals Terminal-Bench 4.1: ${score}% (#${rank} of 48)`, SRC.terminalBench);

const byIndex = (
  tier: QualityTier,
  score: number | null,
  overrides: Partial<ModelTiers>,
): Omit<ModelTiers, "code-generation" | "agentic"> => ({
  chat: indexPlacement(tier, score),
  "classification-extraction": indexPlacement(tier, score),
  summarisation: indexPlacement(tier, score),
  "rag-qa": indexPlacement(tier, score),
  ...overrides,
});

export const MODEL_TIERS: Readonly<Record<string, ModelTiers>> = {
  "gpt-6.3-astra": {
    ...byIndex("frontier", 61, {
      chat: place("frontier", "AA Intelligence Index 61; LMArena text #1 (1552)", SRC.arena),
    }),
    "code-generation": vibeCode("frontier", 85.22, 1),
    agentic: terminalBench("frontier", 71.72, 1),
  },
  "gpt-6.2-sol": {
    ...byIndex("strong", 54, {}),
    "code-generation": vibeCode("strong", 79.48, 7),
    agentic: terminalBench("strong", 58.08, 11),
  },
  "gpt-6.1-terra": {
    ...byIndex("strong", 47, {}),
    "code-generation": vibeCode("strong", 75.52, 16),
    agentic: terminalBench("strong", 51.01, 15),
  },
  "gpt-6-luna": {
    ...byIndex("efficient", 24, {}),
    "code-generation": vibeCode("efficient", 65.31, 39),
    agentic: terminalBench("efficient", null),
  },
  "claude-fable-5-2": {
    ...byIndex("frontier", 62, {
      chat: place("frontier", "AA Intelligence Index 62; LMArena text #6 (1506)", SRC.arena),
    }),
    "code-generation": vibeCode("frontier", 83.52, 2),
    agentic: terminalBench("frontier", 66.16, 3),
  },
  "claude-opus-5-6": {
    ...byIndex("frontier", 65, {}),
    "code-generation": vibeCode("frontier", 80.47, 5),
    agentic: terminalBench("frontier", 67.17, 2),
  },
  "claude-sonnet-5-6": {
    ...byIndex("frontier", 59, {}),
    "code-generation": vibeCode("frontier", 83.29, 3),
    agentic: terminalBench("frontier", 62.63, 9),
  },
  "claude-haiku-5-5": {
    ...byIndex("efficient", 34, {
      "classification-extraction": place(
        "efficient",
        "AA Intelligence Index 34; Anthropic positions it 'For high-volume, latency-sensitive tasks such as classification, extraction, and routing'",
        SRC.anthropicModels,
      ),
    }),
    "code-generation": vibeCode("strong", 76.59, 12),
    agentic: terminalBench("efficient", 35.86, 30),
  },
  "gemini-4-carbon": {
    ...byIndex("strong", 55, {
      chat: place("frontier", "AA Intelligence Index 55; LMArena text #2 (1528)", SRC.arena),
    }),
    "code-generation": vibeCode("strong", 75.77, 15),
    agentic: terminalBench("frontier", 64.14, 5),
  },
  "gemini-4-neon": {
    ...byIndex("frontier", 59, {
      chat: place("frontier", "AA Intelligence Index 59; LMArena text #4 (1514)", SRC.arena),
    }),
    "code-generation": vibeCode("frontier", 80.23, 6),
    agentic: terminalBench("frontier", 63.64, 7),
  },
  "gemini-helium": {
    ...byIndex("strong", 55, {
      chat: place("strong", "AA Intelligence Index 55; LMArena text #14 (1497)", SRC.arena),
    }),
    "code-generation": vibeCode("strong", 74.88, 20),
    agentic: terminalBench("strong", 46.97, 19),
  },
  "gemini-3.5-flash-lite": {
    ...byIndex("efficient", null, {}),
    "code-generation": vibeCode("efficient", null),
    agentic: terminalBench("efficient", null),
  },
  "mistral-large-4-0": {
    ...byIndex("efficient", 24, {}),
    "code-generation": vibeCode("efficient", 63.74, 46),
    agentic: terminalBench("efficient", 26.26, 34),
  },
  "mistral-small-4-0-26-03": {
    ...byIndex("efficient", null, {}),
    "code-generation": vibeCode("efficient", null),
    agentic: terminalBench("efficient", null),
  },
  "ministral-3-3b-25-12": {
    ...byIndex("efficient", null, {}),
    "code-generation": vibeCode("efficient", null),
    agentic: terminalBench("efficient", null),
  },
  "deepseek-v4-pro": {
    ...byIndex("efficient", null, {}),
    "code-generation": vibeCode("efficient", 64.56, 42),
    agentic: terminalBench("efficient", null),
  },
  "deepseek-flash": {
    ...byIndex("efficient", 38, {
      summarisation: place(
        "strong",
        "Vectara hallucination leaderboard (2026-11-30): DeepSeek-V4.1-Flash 4.2% hallucination, 99.9% answer rate; AA Intelligence Index 38",
        SRC.vectara,
        "Raised one tier above its general index because a direct summarisation benchmark lists this exact model with the lowest hallucination rate of any catalog model it covers.",
      ),
    }),
    "code-generation": vibeCode("strong", 72.93, 23),
    agentic: terminalBench("strong", 44.95, 21),
  },
  "openai/gpt-oss-120b": {
    ...byIndex("efficient", null, {}),
    "code-generation": vibeCode("efficient", null),
    agentic: terminalBench("efficient", null),
  },
  "openai/gpt-oss-20b": {
    ...byIndex("efficient", null, {}),
    "code-generation": vibeCode("efficient", null),
    agentic: terminalBench("efficient", null),
  },
};

const ALL_TIERS: readonly QualityTier[] = QUALITY_TIERS;
const FRONTIER_OR_STRONG: readonly QualityTier[] = ["frontier", "strong"];
const FRONTIER_ONLY: readonly QualityTier[] = ["frontier"];

export const ACCEPTABLE_TIERS: Readonly<
  Record<TaskType, Record<QualityRequirement, readonly QualityTier[]>>
> = {
  chat: { "must-stay-frontier": FRONTIER_ONLY, "good-enough": FRONTIER_OR_STRONG, "cheapest-that-works": ALL_TIERS },
  "classification-extraction": { "must-stay-frontier": FRONTIER_ONLY, "good-enough": ALL_TIERS, "cheapest-that-works": ALL_TIERS },
  summarisation: { "must-stay-frontier": FRONTIER_ONLY, "good-enough": FRONTIER_OR_STRONG, "cheapest-that-works": ALL_TIERS },
  "code-generation": { "must-stay-frontier": FRONTIER_ONLY, "good-enough": FRONTIER_OR_STRONG, "cheapest-that-works": FRONTIER_OR_STRONG },
  "rag-qa": { "must-stay-frontier": FRONTIER_ONLY, "good-enough": FRONTIER_OR_STRONG, "cheapest-that-works": ALL_TIERS },
  agentic: { "must-stay-frontier": FRONTIER_ONLY, "good-enough": FRONTIER_OR_STRONG, "cheapest-that-works": FRONTIER_OR_STRONG },
};

export const meetsRequirement = (
  tier: QualityTier,
  task: TaskType,
  requirement: QualityRequirement,
): boolean => ACCEPTABLE_TIERS[task][requirement].includes(tier);
