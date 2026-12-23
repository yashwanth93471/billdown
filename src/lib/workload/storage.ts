import { z } from "zod";
import { draftLineSchema, emptyLine, type DraftLine } from "./draft";
import { LIMITS } from "./schema";

export const STORAGE_KEY = "billdown:workload";
export const STORAGE_VERSION = 1;

const storedSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  lines: z.array(draftLineSchema).min(1).max(LIMITS.maxLines),
});

export type LoadedDraft = {
  lines: DraftLine[];
  /** "none": nothing saved yet. "restored": saved form loaded. "reset": saved data was unreadable and was discarded. */
  status: "none" | "restored" | "reset";
};

export const initialDraft = (): DraftLine[] => [emptyLine("line-1")];

/** Never throws: corrupt, outdated or tampered data falls back to a fresh form. */
export const parseStoredDraft = (raw: string | null): LoadedDraft => {
  if (raw === null) return { lines: initialDraft(), status: "none" };
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return { lines: initialDraft(), status: "reset" };
    const ids = parsed.data.lines.map((l) => l.id);
    if (new Set(ids).size !== ids.length) return { lines: initialDraft(), status: "reset" };
    return { lines: parsed.data.lines, status: "restored" };
  } catch {
    return { lines: initialDraft(), status: "reset" };
  }
};

export const serialiseDraft = (lines: readonly DraftLine[]): string =>
  JSON.stringify({ version: STORAGE_VERSION, lines });
