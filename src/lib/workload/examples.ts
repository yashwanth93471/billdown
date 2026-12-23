import type { Workload } from "./schema";

export type ExampleWorkload = { title: string; description: string; workload: Workload };

/**
 * Illustrative workloads. Token counts and shares are assumptions chosen to look like typical
 * deployments, not measurements from any real customer.
 */
export const EXAMPLE_WORKLOADS: readonly ExampleWorkload[] = [
  {
    title: "Support bot and nightly ticket tagging",
    description:
      "The brief's example: a support bot on a GPT-4-class model, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets.",
    workload: {
      lines: [
        {
          id: "example-support-bot",
          name: "Support bot",
          modelId: "gpt-4.1",
          requestsPerMonth: 40_000,
          inputTokens: 3000,
          outputTokens: 300,
          taskType: "chat",
          qualityRequirement: "good-enough",
          repeatedPrefixPct: 67,
          canWaitPct: 0,
          alreadyCaching: true,
          alreadyBatching: false,
        },
        {
          id: "example-ticket-tagging",
          name: "Nightly ticket tagging",
          modelId: "gpt-4.1",
          requestsPerMonth: 200_000,
          inputTokens: 800,
          outputTokens: 20,
          taskType: "classification-extraction",
          qualityRequirement: "cheapest-that-works",
          repeatedPrefixPct: 50,
          canWaitPct: 100,
          alreadyCaching: true,
          alreadyBatching: false,
        },
      ],
    },
  },
  {
    title: "Docs Q&A assistant",
    description: "A retrieval-augmented help-centre assistant on Claude Sonnet 5.6, 150k questions a month, no caching set up yet.",
    workload: {
      lines: [
        {
          id: "example-docs-qa",
          name: "Docs Q&A",
          modelId: "claude-sonnet-5-6",
          requestsPerMonth: 150_000,
          inputTokens: 6000,
          outputTokens: 400,
          taskType: "rag-qa",
          qualityRequirement: "good-enough",
          repeatedPrefixPct: 25,
          canWaitPct: 0,
          alreadyCaching: false,
          alreadyBatching: false,
        },
      ],
    },
  },
  {
    title: "Coding agent and document summaries",
    description:
      "A coding agent on Claude Opus 5.6 that must stay frontier, plus a nightly summarisation job on Gemini Carbon.",
    workload: {
      lines: [
        {
          id: "example-coding-agent",
          name: "Coding agent",
          modelId: "claude-opus-5-6",
          requestsPerMonth: 20_000,
          inputTokens: 40_000,
          outputTokens: 2000,
          taskType: "agentic",
          qualityRequirement: "must-stay-frontier",
          repeatedPrefixPct: 75,
          canWaitPct: 20,
          alreadyCaching: false,
          alreadyBatching: false,
        },
        {
          id: "example-summaries",
          name: "Nightly document summaries",
          modelId: "gemini-4-carbon",
          requestsPerMonth: 500_000,
          inputTokens: 4000,
          outputTokens: 300,
          taskType: "summarisation",
          qualityRequirement: "good-enough",
          repeatedPrefixPct: 10,
          canWaitPct: 100,
          alreadyCaching: true,
          alreadyBatching: false,
        },
      ],
    },
  },
];
