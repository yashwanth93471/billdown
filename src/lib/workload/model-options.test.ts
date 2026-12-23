import { describe, expect, it } from "vitest";
import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import { modelOptionGroups } from "./model-options";

describe("model picker groups", () => {
  const groups = modelOptionGroups();

  it("lists every catalog model exactly once", () => {
    const ids = groups.flatMap((g) => g.models.map((m) => m.id));
    expect([...ids].sort()).toEqual(MODEL_CATALOG.map((m) => m.id).sort());
  });

  it("puts legacy models only in clearly marked legacy groups", () => {
    for (const group of groups) {
      for (const option of group.models) {
        const legacy = MODEL_CATALOG.find((m) => m.id === option.id)?.lineupRole === "legacy";
        expect(group.legacy, option.id).toBe(legacy);
        if (legacy) expect(option.label).toMatch(/LEGACY/);
      }
      if (group.legacy) expect(group.label).toMatch(/legacy \(priced, never recommended\)/);
    }
  });

  it("groups by provider with current models before that provider's legacy ones", () => {
    expect(groups.map((g) => g.label).slice(0, 2)).toEqual(["OpenAI", "OpenAI · legacy (priced, never recommended)"]);
  });
});
