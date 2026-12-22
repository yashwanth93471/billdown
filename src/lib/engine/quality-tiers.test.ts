import { describe, expect, it } from "vitest";
import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import {
  ACCEPTABLE_TIERS,
  MODEL_TIERS,
  QUALITY_REQUIREMENTS,
  QUALITY_TIERS,
  TASK_TYPES,
  meetsRequirement,
} from "./quality-tiers";

describe("quality tiers", () => {
  it("gives every non-legacy catalog model a tier for every task type", () => {
    for (const model of MODEL_CATALOG.filter((m) => m.lineupRole !== "legacy")) {
      const tiers = MODEL_TIERS[model.id];
      expect(tiers, model.id).toBeDefined();
      for (const task of TASK_TYPES) {
        expect(QUALITY_TIERS, `${model.id} / ${task}`).toContain(tiers?.[task].tier);
      }
    }
  });

  it("has tier entries only for non-legacy catalog models", () => {
    const catalogIds = new Set(MODEL_CATALOG.filter((m) => m.lineupRole !== "legacy").map((m) => m.id));
    expect(Object.keys(MODEL_TIERS).filter((id) => !catalogIds.has(id))).toEqual([]);
  });

  it("backs every placement with evidence and an https source", () => {
    for (const [id, tiers] of Object.entries(MODEL_TIERS)) {
      for (const task of TASK_TYPES) {
        expect(tiers[task].evidence.length, `${id} / ${task}`).toBeGreaterThan(0);
        expect(new URL(tiers[task].sourceUrl).protocol, `${id} / ${task}`).toBe("https:");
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
