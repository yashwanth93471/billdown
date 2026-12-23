import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import { PROVIDERS, type ModelPricing } from "@/lib/pricing/schema";
import { PROVIDER_LABELS, ROLE_LABELS } from "./labels";

export type ModelOptionGroup = { label: string; legacy: boolean; models: { id: string; label: string }[] };

const ROLE_ORDER = ["flagship", "mid", "small"] as const;

const optionLabel = (m: ModelPricing): string =>
  `${m.displayName} (${ROLE_LABELS[m.lineupRole]}) · $${m.inputPerMTok} in / $${m.outputPerMTok} out per 1M`;

/** Models grouped by provider: current models first (flagship → small), then that provider's legacy models. */
export const modelOptionGroups = (catalog: readonly ModelPricing[] = MODEL_CATALOG): ModelOptionGroup[] =>
  PROVIDERS.flatMap((provider) => {
    const models = catalog.filter((m) => m.provider === provider);
    const current = ROLE_ORDER.flatMap((role) => models.filter((m) => m.lineupRole === role));
    const legacy = models.filter((m) => m.lineupRole === "legacy");
    return [
      { label: PROVIDER_LABELS[provider], legacy: false, models: current.map((m) => ({ id: m.id, label: optionLabel(m) })) },
      {
        label: `${PROVIDER_LABELS[provider]} · legacy (priced, never recommended)`,
        legacy: true,
        models: legacy.map((m) => ({ id: m.id, label: `${optionLabel(m)} · LEGACY` })),
      },
    ].filter((group) => group.models.length > 0);
  });
