import type { QualityRequirement, QualityTier, TaskType } from "@/lib/engine/quality-tiers";
import type { LineupRole, Provider } from "@/lib/pricing/schema";

export const TASK_LABELS: Readonly<Record<TaskType, string>> = {
  chat: "Chat",
  "classification-extraction": "Classification / extraction",
  summarisation: "Summarisation",
  "code-generation": "Code generation",
  "rag-qa": "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

/** Task names for use mid-sentence. */
export const TASK_PHRASES: Readonly<Record<TaskType, string>> = {
  chat: "chat",
  "classification-extraction": "classification and extraction",
  summarisation: "summarisation",
  "code-generation": "code generation",
  "rag-qa": "RAG and Q&A",
  agentic: "agentic, multi-step work",
};

export const REQUIREMENT_LABELS: Readonly<Record<QualityRequirement, string>> = {
  "must-stay-frontier": "Must stay frontier",
  "good-enough": "Good enough is fine",
  "cheapest-that-works": "Cheapest that works",
};

export const TIER_LABELS: Readonly<Record<QualityTier, string>> = {
  frontier: "Frontier",
  strong: "Strong",
  efficient: "Efficient",
};

export const PROVIDER_LABELS: Readonly<Record<Provider, string>> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
};

export const ROLE_LABELS: Readonly<Record<LineupRole, string>> = {
  flagship: "flagship",
  mid: "mid-tier",
  small: "small",
  legacy: "legacy",
};
