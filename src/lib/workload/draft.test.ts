import { describe, expect, it } from "vitest";
import { defaultAlreadyCaching, emptyLine, parseNumber, toDraftLine, validateDraft, validateLine } from "./draft";
import { EXAMPLE_WORKLOADS } from "./examples";
import { parseStoredDraft, serialiseDraft, STORAGE_VERSION } from "./storage";

const filled = { ...emptyLine("a"), modelId: "gpt-6.2-sol", requestsPerMonth: "40,000", inputTokens: "3000", outputTokens: "300" };

describe("form validation through the shared schema", () => {
  it("accepts a complete line and parses thousands separators", () => {
    const result = validateLine(filled);
    expect(result.ok && result.line.requestsPerMonth).toBe(40_000);
  });

  it("reports an inline error per field", () => {
    const result = validateLine({ ...filled, modelId: "", inputTokens: "", repeatedPrefixPct: "140", requestsPerMonth: "2.5" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.modelId).toBe("Choose a model");
    expect(result.errors.inputTokens).toBe("Input tokens must be a number");
    expect(result.errors.repeatedPrefixPct).toBe("Repeated prefix share can't be above 100%");
    expect(result.errors.requestsPerMonth).toBe("Requests per month must be a whole number");
  });

  it("validates every line and keys errors by line id", () => {
    const result = validateDraft([filled, { ...filled, id: "b", outputTokens: "-1" }]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toEqual(["b"]);
  });

  it("round-trips every example workload", () => {
    for (const example of EXAMPLE_WORKLOADS) {
      const result = validateDraft(example.workload.lines.map(toDraftLine));
      expect(result.ok && result.workload, example.title).toEqual(example.workload);
    }
  });

  it("treats an empty field as missing, not zero", () => {
    expect(parseNumber("")).toBeNaN();
    expect(parseNumber("1 000")).toBe(1000);
  });
});

describe("already caching default", () => {
  it("is on for automatic caching and off for opt-in or undocumented caching", () => {
    expect(defaultAlreadyCaching("gpt-6.2-sol")).toBe(true);
    expect(defaultAlreadyCaching("claude-sonnet-5-6")).toBe(false);
    expect(defaultAlreadyCaching("mistral-large-4-0")).toBe(false);
  });
});

describe("saved form state", () => {
  it("restores what was saved", () => {
    expect(parseStoredDraft(serialiseDraft([filled]))).toEqual({ lines: [filled], status: "restored" });
  });

  it("starts fresh when nothing is saved", () => {
    expect(parseStoredDraft(null).status).toBe("none");
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["an old version", JSON.stringify({ version: STORAGE_VERSION + 1, lines: [filled] })],
    ["a wrong shape", JSON.stringify({ version: STORAGE_VERSION, lines: [{ id: 1 }] })],
    ["no lines", JSON.stringify({ version: STORAGE_VERSION, lines: [] })],
    ["duplicate line ids", serialiseDraft([filled, filled])],
    ["a non-object", "42"],
  ])("recovers safely from %s", (_, raw) => {
    const loaded = parseStoredDraft(raw);
    expect(loaded.status).toBe("reset");
    expect(loaded.lines).toHaveLength(1);
  });
});
