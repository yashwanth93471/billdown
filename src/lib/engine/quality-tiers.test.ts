import { describe, expect, it } from "vitest";
import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import {
  ACCEPTABLE_TIERS,
  GROUNDED_TASKS,
  MODEL_TIERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  VECTARA_EXACT_RESULTS,
  failsHallucinationCutoff,
  isRecommendable,
  meetsRequirement,
  type ModelTiers,
} from "./quality-tiers";

const currentModels = MODEL_CATALOG.filter((m) => m.lineupRole !== "legacy");
const legacyModels = MODEL_CATALOG.filter((m) => m.lineupRole === "legacy");

const everyCombination = TASK_TYPES.flatMap((task) =>
  QUALITY_REQUIREMENTS.map((requirement) => ({ task, requirement })),
);

describe("quality tiers", () => {
  it("gives every current catalog model a placement for every task type", () => {
    for (const model of currentModels) {
      for (const task of TASK_TYPES) {
        expect(MODEL_TIERS[model.id]?.[task], `${model.id} / ${task}`).toBeDefined();
      }
    }
  });

  it("has placements only for current catalog models, never for legacy ones", () => {
    const currentIds = new Set(currentModels.map((m) => m.id));
    expect(Object.keys(MODEL_TIERS).filter((id) => !currentIds.has(id))).toEqual([]);
    expect(legacyModels.length).toBeGreaterThan(0);
  });

  it("backs every rated or excluded placement with evidence and an https source", () => {
    for (const [id, tiers] of Object.entries(MODEL_TIERS)) {
      for (const task of TASK_TYPES) {
        const placement = tiers[task];
        if (placement.status === "unrated") {
          expect(placement.reason.length, `${id} / ${task}`).toBeGreaterThan(0);
          continue;
        }
        expect(placement.evidence.length, `${id} / ${task}`).toBeGreaterThan(0);
        expect(new URL(placement.sourceUrl).protocol, `${id} / ${task}`).toBe("https:");
      }
    }
  });

  it("makes each requirement at least as permissive as the stricter one", () => {
    for (const task of TASK_TYPES) {
      const [strict, middle, loose] = QUALITY_REQUIREMENTS.map((r) => ACCEPTABLE_TIERS[task][r]);
      expect(strict, task).toEqual(["frontier"]);
      expect(middle?.every((t) => loose?.includes(t)), task).toBe(true);
      expect(strict?.every((t) => middle?.includes(t)), task).toBe(true);
    }
  });

  it("never lets an efficient model meet 'good enough' for agentic work", () => {
    expect(meetsRequirement("efficient", "agentic", "good-enough")).toBe(false);
    expect(meetsRequirement("efficient", "classification-extraction", "good-enough")).toBe(true);
  });
});

describe("recommendation eligibility", () => {
  it("never recommends a legacy model for any task or requirement", () => {
    for (const model of legacyModels) {
      for (const { task, requirement } of everyCombination) {
        expect(isRecommendable(model, task, requirement), `${model.id} / ${task} / ${requirement}`).toBe(false);
      }
    }
  });

  it("never recommends an unrated or excluded placement", () => {
    for (const model of currentModels) {
      for (const { task, requirement } of everyCombination) {
        const status = MODEL_TIERS[model.id]?.[task].status;
        if (status === "rated") continue;
        expect(isRecommendable(model, task, requirement), `${model.id} / ${task} / ${requirement}`).toBe(false);
      }
    }
  });

  it("refuses a legacy model even if tier data were supplied for it", () => {
    const frontierEverywhere = Object.fromEntries(
      TASK_TYPES.map((task) => [
        task,
        { status: "rated", tier: "frontier", evidence: "x", sourceUrl: "https://example.com", judgmentCall: null },
      ]),
    ) as ModelTiers;
    const legacy = { id: "old-model", lineupRole: "legacy" as const };
    expect(isRecommendable(legacy, "chat", "cheapest-that-works", { "old-model": frontierEverywhere })).toBe(false);
  });

  it("leaves at least one recommendable model for every task and requirement", () => {
    for (const { task, requirement } of everyCombination) {
      const eligible = currentModels.filter((m) => isRecommendable(m, task, requirement));
      expect(eligible.length, `${task} / ${requirement}`).toBeGreaterThan(0);
    }
  });
});

describe("hallucination cutoff", () => {
  it("excludes every model with a failing exact-version Vectara result from grounded tasks", () => {
    for (const [id, result] of Object.entries(VECTARA_EXACT_RESULTS)) {
      for (const task of GROUNDED_TASKS) {
        const status = MODEL_TIERS[id]?.[task].status;
        expect(status === "excluded", `${id} / ${task}`).toBe(failsHallucinationCutoff(result));
      }
    }
  });

  it("rules Ministral 3 3B out of summarisation and RAG/Q&A", () => {
    expect(MODEL_TIERS["ministral-3-3b-25-12"]?.summarisation.status).toBe("excluded");
    expect(MODEL_TIERS["ministral-3-3b-25-12"]?.["rag-qa"].status).toBe("excluded");
  });
});
