# Tests

76 automated tests in 7 files, all run by Vitest. CI runs them on every push to `main` (see [.github/workflows/ci.yml](.github/workflows/ci.yml)), after lint and type-check.

## How to run

```bash
npm ci
npm test                                         # all tests, once
npx vitest run src/lib/engine/analyse.test.ts    # one file
npx vitest                                       # watch mode
npm run examples                                 # print three example workloads at live prices with full arithmetic
```

On Windows, Vitest uses the `vmThreads` pool (set in [vitest.config.mts](vitest.config.mts)), because a lowercase drive letter in VS Code's terminal breaks the default pool.

Engine tests use a **fixture catalog with round prices** ([src/lib/engine/test-fixtures.ts](src/lib/engine/test-fixtures.ts)), so every expected value can be worked out by hand. The arithmetic is written in a comment next to each assertion. A few tests also run on live catalog prices.

## Cost engine

### [src/lib/engine/analyse.test.ts](src/lib/engine/analyse.test.ts) (25 tests)
| Test | What it covers |
|---|---|
| downgrade › moves to the cheapest model that meets the requirement | $15.00 → $4.50, a downgrade saving of $10.50 |
| downgrade › respects the tier allowed for each task | Chat "good enough" excludes efficient models; classification "cheapest that works" allows them; code generation never drops to efficient |
| downgrade › never picks a legacy or unrated model, even when it is cheapest | Every task × requirement: the plan and the top options never contain the cheapest legacy or unrated fixture |
| downgrade › keeps the current model and says so when nothing cheaper is recommendable | Downgrade saving 0, and the reason says why |
| downgrade › only suggests models whose context window fits, and warns when the current one doesn't | A 300,000-token request only goes to a model that fits, and the user is warned |
| routing › sends the assumed easy share to the cheapest model that works | 30% to the cheapest model: 0.3 × ($1.40 − $0.70) = $0.21 |
| routing › never routes or moves 'must stay frontier' below frontier, on live prices | Every live model × task: no routing, and every stream is the current model or frontier-rated |
| caching › prices the cache on the recommended model, not the replaced one | Caching saving uses the new model's prices and lifetime ($3.630495), not the replaced model's ($1.993105 standalone) |
| caching › gives no caching saving below the minimum token count | A 999-token prefix against a 1,000-token minimum gives 0; at 1,000 there is a saving |
| caching › gives a low hit rate for low traffic, and no saving when that makes caching cost more | Hit rate 0.013793 at 10 requests/month; never a negative caching saving |
| caching › does not credit 'already caching' as a new saving | An existing cache is in the current cost; the caching saving is 0 |
| batch › discounts only the share that can wait | 40% at half price saves $0.60 of $3.00 |
| batch › stacks with caching when batchStacksWithCache is true | Batch halves the cached price on the waitable share |
| batch › keeps caching instead of batch when they don't stack and caching is cheaper | Stacking `false`: batch rejected |
| batch › uses batch instead of caching on the waitable share when batch is cheaper and they don't stack | Stacking `false`, low hit rate: batch chosen, saving $0.48758641 |
| batch › treats undocumented stacking as not stacking and says so | Stacking `null`: no batch cache discount, and an assumption is shown |
| savings arithmetic › adds incremental savings up to current minus optimised, never negative (fixtures) | **No double-counting.** For 8 models × 6 tasks × 3 requirements × 3 share levels, lever savings sum to current − optimised within 1e-9, and every saving (incremental and standalone) is ≥ 0 |
| savings arithmetic › adds incremental savings up exactly on live prices for every model | The same check on every live catalog model |
| savings arithmetic › returns zero savings for an already efficient workload | All levers 0; "Keep your current setup." |
| report › keeps the committed-capacity discount out of the headline | Totals $18 → $6.90; committed $1.38 is separate; lever savings sum to the headline |
| report › explains tokenizer, reasoning tokens, quality testing and unrated models | The required report notes are present |
| edge cases › prices zero requests and zero tokens at $0 with no savings | Zero traffic and zero tokens |
| edge cases › handles 0% and 100% shares | No prefix and no waitable share give 0; 100% can wait halves the cost |
| edge cases › returns an error line for an unknown model instead of throwing | An unknown model gives an error line; other lines are still totalled |
| edge cases › lists up to three options with price, tier and trade-off | Options are sorted by optimised cost, each with a tier and a trade-off |

### [src/lib/engine/stream-cost.test.ts](src/lib/engine/stream-cost.test.ts) (8 tests)
| Test | What it covers |
|---|---|
| current cost › prices input and output at list prices | 1M × $10 + 0.1M × $50 = $15 |
| current cost › applies long-context prices to the whole request above the threshold | 150,000-token requests pay long-context input and output prices: $3.10 |
| current cost › uses standard prices at exactly the threshold | 100,000 tokens is not over the threshold: $1.05 |
| current cost › includes an existing cache in the current cost | $1.291763 cached vs $10.368 uncached |
| cache hit rate › is 1 − exp(−TTL / average gap between requests) | 0.972676 and 0.259182 at a 1,000 s gap |
| cache hit rate › is low for low traffic | 0.0011567 at 10 requests/month with a 300 s lifetime |
| cache hit rate › is zero with no requests | No division by zero |
| live prices on a change date › doubles a Gemini 3.8 Flash line's cost from 2027-01-01 | The engine uses `priceAt` with the date passed in: $1,125 → $2,250 |

### [src/lib/engine/quality-tiers.test.ts](src/lib/engine/quality-tiers.test.ts) (11 tests)
| Test | What it covers |
|---|---|
| quality tiers › gives every current catalog model a placement for every task type | Complete tier table |
| quality tiers › has placements only for current catalog models, never for legacy ones | Legacy models have no tiers |
| quality tiers › backs every rated or excluded placement with evidence and an https source | Every placement is sourced |
| quality tiers › makes each requirement at least as permissive as the stricter one | Requirement mapping is ordered |
| quality tiers › never lets an efficient model meet 'good enough' for agentic work | Mapping judgment calls |
| recommendation eligibility › never recommends a legacy model for any task or requirement | `isRecommendable` refuses legacy models |
| recommendation eligibility › never recommends an unrated or excluded placement | Missing evidence is never permission |
| recommendation eligibility › refuses a legacy model even if tier data were supplied for it | Defence in depth |
| recommendation eligibility › leaves at least one recommendable model for every task and requirement | No empty recommendation sets |
| hallucination cutoff › excludes every model with a failing exact-version Vectara result from grounded tasks | 15% / 95% cutoff applied |
| hallucination cutoff › rules Ministral 3 3B out of summarisation and RAG/Q&A | Known failing case |

## Pricing data

### [src/lib/pricing/catalog.test.ts](src/lib/pricing/catalog.test.ts) (8 tests)
| Test | What it covers |
|---|---|
| pricing catalog › passes the Zod schema | Every price entry is valid |
| pricing catalog › covers all six required providers with a flagship and a small model each | Lineup requirement |
| pricing catalog › gives every listed cache write price a numeric lifetime | Cache lifetimes in seconds |
| pricing catalog › records cache activation per provider as documented, with a source | automatic / opt-in / null per provider, each with an https source |
| pricing catalog › documents in notes why a provider has no mid-tier model | DeepSeek and Groq gaps explained |
| pricing schema › rejects a cache read price above the input price | Schema rule |
| pricing schema › rejects listed write billing without write prices | Schema rule |
| pricing schema › rejects duplicate model ids | Schema rule |

### [src/lib/pricing/price-at.test.ts](src/lib/pricing/price-at.test.ts) (7 tests)
| Test | What it covers |
|---|---|
| Gemini 3.8 Flash › keeps the 2026 prices on 2026-12-31 | Day before the change |
| Gemini 3.8 Flash › uses the 2027 prices from 2027-01-01 | Day of the change |
| Gemini 4 cache write change › gemini-4-carbon / gemini-4-neon: writes at the input rate on 2027-01-11, at 1.25x from 2027-01-12 | Day before and day of; batch writes stay at the batch input rate |
| Gemini 4 cache write change › does not apply to Gemini Helium, which is not documented as a Gemini 4 model | Scope of the change |
| priceAt › returns a schema-valid model on every change date and the day before | Every dated change produces valid prices |
| priceAt › leaves a model with no price changes untouched | No accidental changes |

## Workload form

### [src/lib/workload/draft.test.ts](src/lib/workload/draft.test.ts) (14 tests)
| Test | What it covers |
|---|---|
| form validation › accepts a complete line and parses thousands separators | "40,000" → 40000 through the shared schema |
| form validation › reports an inline error per field | Missing model, empty tokens, 140%, fractional requests |
| form validation › validates every line and keys errors by line id | Multi-line errors |
| form validation › round-trips every example workload | Examples are valid |
| form validation › treats an empty field as missing, not zero | Empty is not 0 |
| already caching default › is on for automatic caching and off for opt-in or undocumented caching | OpenAI on, Anthropic off, Mistral off |
| saved form state › restores what was saved; starts fresh when nothing is saved | localStorage round-trip |
| saved form state › recovers safely from invalid JSON, an old version, a wrong shape, no lines, duplicate line ids, a non-object (6 tests) | Corrupt or outdated data resets without throwing |

### [src/lib/workload/model-options.test.ts](src/lib/workload/model-options.test.ts) (3 tests)
| Test | What it covers |
|---|---|
| model picker groups › lists every catalog model exactly once | Nothing missing or duplicated |
| model picker groups › puts legacy models only in clearly marked legacy groups | Legacy marking |
| model picker groups › groups by provider with current models before that provider's legacy ones | Ordering |

## Not yet covered
- **Validating LLM output:** the plain-English intake is Day 3 work. The brief requires at least 2 tests on it; they will be added with the intake.
- **The browser path** (form → API → results) was checked by hand on 2026-12-23 with a Playwright script run outside the repo, not by an automated test in CI.
