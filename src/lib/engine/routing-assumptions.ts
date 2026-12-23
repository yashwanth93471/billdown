import type { TaskType } from "./quality-tiers";

export type RoutingAssumption = { easySharePct: number; reason: string };

/**
 * ASSUMPTIONS, not measurements. The share of each task's requests assumed easy enough for the
 * cheapest model rated for the task. No public dataset measures this across workloads, so these
 * are deliberately cautious round numbers. Users should replace them with their own traffic data.
 */
export const ROUTING_ASSUMPTIONS: Readonly<Record<TaskType, RoutingAssumption>> = {
  "classification-extraction": {
    easySharePct: 50,
    reason: "Assumption: many labels and fields are unambiguous; half of requests is assumed easy.",
  },
  chat: {
    easySharePct: 30,
    reason: "Assumption: greetings, FAQs and short follow-ups are a minority of chat turns; 30% is assumed easy.",
  },
  summarisation: {
    easySharePct: 30,
    reason: "Assumption: short, well-structured documents are assumed to be 30% of summarisation requests.",
  },
  "rag-qa": {
    easySharePct: 30,
    reason: "Assumption: questions answered by one retrieved passage are assumed to be 30% of requests.",
  },
  "code-generation": {
    easySharePct: 20,
    reason: "Assumption: boilerplate and small edits are assumed to be 20%; broken code costs more than tokens.",
  },
  agentic: {
    easySharePct: 10,
    reason: "Assumption: one failed step can sink a whole run, so only 10% of agentic requests is assumed easy.",
  },
};
