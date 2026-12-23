export const COMMITTED_DISCOUNT = 0.2;

export const REPORT_NOTES = {
  tokenizer:
    "Token counts vary by tokenizer: the same text can be a different number of tokens on each model (Anthropic says its newer tokenizer produces about 30% more tokens for the same text), so a switch can change your token counts.",
  reasoning:
    "Reasoning (thinking) tokens are billed as output tokens. Include them in your average output tokens, or the cost will be too low.",
  quality:
    "Quality tiers come from public benchmarks, not your prompts. Test any recommended model on your own data before switching.",
  unrated:
    "Models without current benchmark evidence, including the open-weight models on Groq, can be priced as your current model but are never recommended.",
  committed:
    "Committed capacity is an assumed flat 20% off the optimised spend through Meterline. It is shown separately and is not in the headline savings.",
  levers:
    "Levers are applied in order: downgrade, routing, caching, batch. Each saving is the drop in total cost from the step before, so they add up to the total and nothing is counted twice.",
} as const;

export const STANDALONE_LABEL = "Not additive: each figure is that lever alone on your current setup.";

export const usd = (n: number): string =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const pct = (fraction: number): string => `${Math.round(fraction * 100)}%`;
