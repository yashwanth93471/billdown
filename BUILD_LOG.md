# Build log

## Day 1 — 2026-12-22
**Hours worked:** 2
**Shipped today:** Named the product Billdown and scaffolded it (Next.js 16, strict TypeScript, Tailwind, Zod, Vitest, ESLint). Added CI that runs lint, type-check and tests on every push to main. Created the public repo and deployed the landing page to https://billdown.vercel.app/. Built a Zod-validated price catalog: 19 current models across OpenAI, Anthropic, Google, Mistral, DeepSeek and Groq, plus 10 legacy models, with cache, batch, long-context and off-peak prices and cache lifetimes in seconds. Wrote PRICING_SOURCES.md with an official URL and check date for every price. Added evidence-backed quality tiers for 6 task types with rated, unrated and excluded statuses, a hallucination cutoff and a recommendation-eligibility check, documented in MODEL_TIERS.md. Added CLAUDE.md, a 10-question interview script and blank CUSTOMER_CONVERSATIONS.md templates. 18 tests pass.
**Learned:** Missing benchmark data is not the same as low quality. Our first version put models with no scores in the "efficient" tier, so the tool could have recommended Ministral 3 3B for summarisation even though it shows a 24.2% hallucination rate. An AI review of the repo caught this. Models without evidence are now "unrated" and never recommended. I also learned that caching rules differ a lot between providers: minimum tokens, cache lifetime and write cost all vary.
**Stuck on:** Every Vitest suite failed on Windows because of the lowercase drive letter in the VS Code working directory. Switching to vmThreads on Windows fixed it. Mistral's marketing page and API docs also showed different prices for Mistral Large, so we used the API docs.
**Tomorrow:** Add dated prices, build the cost engine with tests, and build the workload form.

### Assumptions and ambiguities (Day 1)
- **Lineups:** every current general-purpose text model on each provider's official models page is included. DeepSeek and Groq publish only two current priced models each, so they have no mid-tier.
- **Groq's open-weight model:** the brief asks for "at least one open-weight model served by a hosted provider". Groq's only publicly priced production open-weight text models are gpt-oss-120b and gpt-oss-20b (Llama 3.3 70B and 3.1 8B show "ContactSales"), so those two are used.
- **Legacy models:** older models still on an official pricing page are priced so users can select them as their current model, but they are never recommended. Mistral has none: its deprecated models are not on the pricing page and their model pages return 404. DeepSeek and Groq have none either.
- **Derived batch prices:** Mistral and Groq publish only a flat 50% batch discount, so their batch prices are derived from it rather than read from a per-model price list.
- **DeepSeek pricing:** standard price means the peak-hour price; off-peak prices are stored separately.
- **Conflicting sources:** the Mistral Large 4 API docs ($0.7 / $2.1) disagree with the marketing FAQ ($0.5 / $1.5). The API docs value is used.
- **Undocumented values are null:** Mistral Small 4 and Ministral 3 3B cache read prices ("-" on the pricing page), several cache minimums, and cache lifetimes with no fixed figure.
- **Gemini 3.8 Flash:** its listed price runs "through December 31, 2026" and rises on 2027-01-01. Decision: switch to dated prices tomorrow. Until then the catalog stores the current price, flagged as ending 2026-12-31.
- **Quality tiers:**
  - No current primary benchmark means "unrated" (never recommended), not "efficient".
  - Classification/extraction and RAG/Q&A use the Artificial Analysis Intelligence Index as a proxy, because no current benchmark covers those tasks across these models.
  - Code generation never falls to the efficient tier, nor does agentic work, even for "cheapest that works".
- **Hallucination cutoff:** above 15% hallucination or below 95% answer rate on an exact-version Vectara result excludes a model from summarisation and RAG/Q&A. Decision: keep these values.
- **Benchmark mirrors** (third-party copies of leaderboards) were not used; only primary leaderboard pages were.
- **Tooling:**
  - TypeScript stays on ^5 as pinned by the Next.js template, not the newer TypeScript 7.
  - Vitest uses the vmThreads pool on Windows, because a lowercase drive letter in VS Code's terminal made every suite fail.

### Mistakes (Day 1)
- **Commit message error:** commit b7cb905 says "Nine legacy models" but adds ten. The project rules forbid amending history, so it stays as is.
- **Wrong commit count:** my first end-of-day report said 11 commits when the repo had 10.
- **Wrong placement count:** the first MODEL_TIERS.md change list said 35 placements moved from efficient to unrated. The correct number is 32, and it was fixed before committing.

### Assumptions and ambiguities (Day 2, 2026-12-23)
- **Dated prices:** a price change replaces whole top-level price fields (input, output, cache, batch) from its effective date, inclusive. Dates are compared as ISO strings in no particular timezone; the engine is given the date and never reads the clock.
- **Gemini 4 cache write change (2027-01-12):** applied to gemini-4-carbon and gemini-4-neon only. Gemini Helium's pages never call it a Gemini 4 model. TODO-HUMAN: confirm whether Gemini Helium is a Gemini 4 model.
- **Gemini 4 batch writes after 2027-01-12:** the caching page says batch jobs "continue to use free implicit caching", so batch cache writes stay at the batch input rate. A new `batch.cacheWritePerMTok` field holds it; `null` means "scale the standard write price by the batch discount".
- **Opting out of Gemini 4 cache writes** turns off new caching, so it is the same as "no caching" in the engine, not a separate lever.
- **Cache activation for Mistral is `null`:** the page asks for `prompt_cache_key` but never says whether caching happens without it.
- **GPT-4o mini caching is treated as automatic:** the guide does not list supported models, but the pricing page lists a cached-input price for it.
- **Cache lifetimes corrected:** GPT-5.5 (was 86,400 s) and GPT-4.1 are now `null`. "24h" retention "typically" lasts around 30 minutes, so 24 hours is a maximum, not a lifetime.
- **Cutoff wording:** MODEL_TIERS.md now compares the 15% / 95% cutoff only with the four flagship or mid-tier Vectara rows actually checked. The old "97.2%" answer-rate figure was not backed by any recorded row and was replaced with the four rows' real figures.
- **Engine month:** 30 days (2,592,000 s, 720 h), with requests spread evenly (Poisson arrivals) for the cache hit rate.
- **Cache lifetime used:** each model's default lifetime only (for example Anthropic's 5-minute cache, not the 1-hour option). For low-traffic lines the 1-hour write could be cheaper; not modelled yet.
- **Write price when caching:** the write price listed for the default lifetime; "input-rate" models pay the input price; "undocumented" also pays the input price, shown as an assumption.
- **No documented cache minimum** (DeepSeek, Groq, older OpenAI models): the prefix is assumed to qualify, shown as an assumption.
- **Cache storage:** charged only for opt-in caching with a listed storage price, for one copy of the prefix all month. No model in today's catalog has both, so it is never charged on live prices.
- **Undocumented batch/cache stacking (`null`)** is treated as "does not stack", the cautious choice, and shown as an assumption.
- **Already caching and already batching** carry over to every recommended model, including routed streams. If the new model can't cache the prefix (for example it's below the minimum), the result warns "After the change: …".
- **Routing** splits a single stream into main and easy streams; requests that can wait are assumed to be spread evenly across them. The easy shares (50% classification, 30% chat, summarisation and RAG, 20% code, 10% agentic) are assumptions in `src/lib/engine/routing-assumptions.ts`, not measurements.
- **Ties:** when two candidates have the same fully optimised cost, the current model wins, then catalog order.
- **Context fit:** a model fits if input + output tokens per request ≤ its context window.
- **Savings sum:** incremental savings telescope, so they sum to current minus optimised up to floating-point error (tested below 1e-9 relative). Rounding happens only for display.
- **Example workloads:** token counts and shares in `src/lib/workload/examples.ts` are illustrative assumptions, not customer data. The brief's "GPT-4-class models" is read as GPT-4.1.

### Mistakes (Day 2)
- **Wrong hand calculations in five test expectations:** I priced the fixture model "mid" at $1 input instead of $2 in four expected values, and rounded a fifth literal too early. The engine was right; the tests caught my arithmetic and the expectations were corrected before committing.
