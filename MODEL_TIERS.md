# Model quality tiers

The engine only recommends a cheaper model when its placement for the user's task type is **rated** and its tier meets the user's quality requirement. This file is the human-readable version of [src/lib/engine/quality-tiers.ts](src/lib/engine/quality-tiers.ts). Tests check that:

- every current model has a placement for all six task types;
- legacy, unrated and excluded models are never eligible for recommendation;
- the hallucination cutoff is applied to every exact-version Vectara result.

All sources were opened on 2026-12-22. Every figure below comes from the page linked next to it.

## Placement statuses and tiers

Every current model has one placement per task type.

- **Rated**: a current benchmark result places the model in a tier:
  - **frontier**: at or near the top of current independent results for the task;
  - **strong**: clearly capable but measurably behind the leaders;
  - **efficient**: well behind the leaders on the task's benchmark.
- **Unrated**: no current public result for the task. The model can be a user's current model, but it is never recommended for that task. Missing evidence is not read as evidence of low quality, and it is not read as permission to recommend.
- **Excluded**: evidence shows the model is unfit for the task. It is never recommended for it.

**Legacy models** are older models still on an official pricing page, listed in [PRICING_SOURCES.md](PRICING_SOURCES.md). They have no placements. They can be selected as the user's current model and are never recommended.

## Evidence used per task type

| Task type | Primary evidence | Thresholds for rated placements |
|---|---|---|
| Chat | [Artificial Analysis Intelligence Index](https://artificialanalysis.ai/leaderboards/models) + [LMArena text leaderboard](https://arena.ai/leaderboard/text) (Dec 21, 2026) | frontier: index ≥ 58 or LMArena top 10 · strong: 45–57 · efficient: < 45 |
| Classification / extraction | Artificial Analysis Intelligence Index (proxy, judgment) | frontier ≥ 58 · strong 45–57 · efficient < 45 |
| Summarisation | Artificial Analysis Intelligence Index (proxy) + [Vectara hallucination leaderboard](https://github.com/vectara/hallucination-leaderboard) (2026-11-30) | same as above, then the hallucination cutoff |
| Code generation | [Vals Vibe Code Bench v1.1.1](https://www.vals.ai/benchmarks/vibe-code-v1-1-1) (62 models, updated 2026-12-21) | frontier ≥ 80% · strong 70–80% · efficient < 70% |
| RAG / Q&A | Artificial Analysis Intelligence Index (proxy, judgment) + Vectara | same as chat's index thresholds, then the hallucination cutoff |
| Agentic / multi-step | [Vals Terminal-Bench 4.1](https://www.vals.ai/benchmarks/terminal-bench-4-1) (48 models, Mini-SWE-agent harness, updated 2026-12-21) | frontier ≥ 60% · strong 40–60% · efficient < 40% |

A model that isn't listed on a task's primary benchmark is **unrated** for that task. Artificial Analysis scores are for each model's highest-scoring reasoning variant on the page ("Max", "High" or "Xhigh"). Model pages on the same site label the index v5.1.

## Hallucination cutoff (summarisation and RAG/Q&A)

Vectara's leaderboard asks each model to "summarize each document, using only the facts presented in the document" and measures how often the summary contains unsupported facts. That is the core failure in summarisation and grounded Q&A.

**Cutoff:** a model whose exact version is on the Vectara leaderboard is **excluded** from summarisation and RAG/Q&A if:

- its hallucination rate is above **15%**, or
- its answer rate is below **95%**.

Why these numbers:
- **15% hallucination:** this sits above the four flagship or mid-tier rows I checked on the board: Gemini 4 Argon 12.1%, Claude Sonnet 4.6 10.6%, Claude Opus 5.5 9.9% and GPT-5.5 9.3%. So a model is excluded if it hallucinates more than all four of those. I didn't check the rest of the board, so this says nothing about how the cutoff compares with other flagship models.
- **95% answer rate:** a model that declines more than 1 in 20 documents can't be relied on for either task. The same four rows answer 99.1% to 100.0% (Gemini 4 Argon 99.1%, Claude Sonnet 4.6 99.9%, Claude Opus 5.5 99.7%, GPT-5.5 100.0%; re-read 2026-12-23).

The cutoff applies only to exact version matches: the listed name has to identify the same snapshot as the catalog model. Rows such as "gpt-6-astra" or the unversioned "DeepSeek-V4-Pro" were not used.

| Catalog model | Vectara row | Hallucination | Answer rate | Result |
|---|---|---|---|---|
| mistral-small-4-0-26-03 | mistralai/mistral-small-2603 | 9.5% | 85.8% | **excluded** (answer rate) |
| ministral-3-3b-25-12 | mistralai/ministral-3-3b-2512 | 24.2% | 74.3% | **excluded** (both) |
| deepseek-flash | deepseek-ai/DeepSeek-V4.1-Flash | 4.2% | 99.9% | passes |
| openai/gpt-oss-120b | openai/gpt-oss-120b | 14.2% | 99.9% | passes (stays unrated: no index score) |

A passing Vectara result doesn't rate a model on its own. It only shows that the model doesn't fail on hallucination. Legacy models with exact Vectara rows (gpt-5.5 9.3%, gemini-2.5-flash-lite 3.3%, claude-sonnet-4-6 10.6%) are recorded here for reference but are never recommended.

## Placements

F = frontier, S = strong, E = efficient, U = unrated, X = excluded. Cells marked * are judgment calls, explained below.

| Model | Chat | Classification / extraction | Summarisation | Code generation | RAG / Q&A | Agentic |
|---|---|---|---|---|---|---|
| gpt-6.3-astra | F | F | F | F | F | F |
| gpt-6.2-sol | S | S | S | S | S | S |
| gpt-6.1-terra | S | S | S | S | S | S |
| gpt-6-luna | E | E | E | E | E | U |
| claude-fable-5-2 | F | F | F | F | F | F |
| claude-opus-5-6 | F | F | F | F | F | F |
| claude-sonnet-5-6 | F | F | F | F | F | F |
| claude-haiku-5-5 | E | E | E | S | E | E |
| gemini-4-carbon | F | S | S | S | S | F |
| gemini-4-neon | F | F | F | F | F | F |
| gemini-helium | S | S | S | S | S | S |
| gemini-3.5-flash-lite | U | U | U | U | U | U |
| mistral-large-4-0 | E | E | E | E | E | E |
| mistral-small-4-0-26-03 | U | U | X | U | X | U |
| ministral-3-3b-25-12 | U | U | X | U | X | U |
| deepseek-v4-pro | U | U | U | E | U | U |
| deepseek-flash | E | E | S* | S | E | S |
| openai/gpt-oss-120b | U | U | U | U | U | U |
| openai/gpt-oss-20b | U | U | U | U | U | U |

## Figures behind each placement

| Model | AA Intelligence Index | LMArena text | Vals Vibe Code v1.1.1 | Vals Terminal-Bench 4.1 |
|---|---|---|---|---|
| gpt-6.3-astra | 61 (Max) | #1, 1552 | 85.22% (#1) | 71.72% (#1) |
| gpt-6.2-sol | 54 (Max) | no score shown | 79.48% (#7) | 58.08% (#11) |
| gpt-6.1-terra | 47 (Max) | not in top 15 | 75.52% (#16) | 51.01% (#15) |
| gpt-6-luna | 24 (Max) | no score shown | 65.31% (#39) | not listed |
| claude-fable-5-2 | 62 (Max) | #6, 1506 | 83.52% (#2) | 66.16% (#3) |
| claude-opus-5-6 | 65 (Max) | not in top 15 | 80.47% (#5) | 67.17% (#2) |
| claude-sonnet-5-6 | 59 (Max) | not listed | 83.29% (#3) | 62.63% (#9) |
| claude-haiku-5-5 | 34 (Max) | no score shown | 76.59% (#12) | 35.86% (#30) |
| gemini-4-carbon | 55 (High) | #2, 1528 | 75.77% (#15) | 64.14% (#5) |
| gemini-4-neon | 59 (Xhigh) | #4, 1514 | 80.23% (#6) | 63.64% (#7) |
| gemini-helium | 55 (Xhigh) | #14, 1497 | 74.88% (#20) | 46.97% (#19) |
| gemini-3.5-flash-lite | not listed | no score shown | not listed | not listed |
| mistral-large-4-0 | 24 (High) | no score shown | 63.74% (#46) | 26.26% (#34) |
| mistral-small-4-0-26-03 | not listed | not listed | not listed | not listed |
| ministral-3-3b-25-12 | not listed | not listed | not listed | not listed |
| deepseek-v4-pro | not listed | 1459 in cost table, no rank | 64.56% (#42) | not listed (only an unversioned "DeepSeek V4") |
| deepseek-flash | 38 (Max) | not listed | 72.93% (#23) | 44.95% (#21) |
| openai/gpt-oss-120b | not listed | not listed | not listed | not listed |
| openai/gpt-oss-20b | not listed | not listed | not listed | not listed |

Provider positioning that supports a placement but does not set it:
- Anthropic describes Claude Haiku 5.5 as "For high-volume, latency-sensitive tasks such as classification, extraction, and routing" ([models overview](https://platform.claude.com/docs/en/about-claude/models/overview)).
- OpenAI describes GPT-6 Luna as "Our most efficient model for focused, high-volume tasks" ([models](https://developers.openai.com/api/docs/models)).

## Placements changed on 2026-12-22 (follow-up)

The first version placed models with no current evidence in **efficient**. That would have let the engine recommend them under "cheapest that works", so they are now **unrated** or **excluded**.

- **efficient → unrated (32 placements):**
  - gpt-6-luna: agentic.
  - gemini-3.5-flash-lite: all six.
  - mistral-small-4-0-26-03: chat, classification/extraction, code generation, agentic.
  - ministral-3-3b-25-12: chat, classification/extraction, code generation, agentic.
  - deepseek-v4-pro: chat, classification/extraction, summarisation, RAG/Q&A, agentic.
  - openai/gpt-oss-120b: all six.
  - openai/gpt-oss-20b: all six.
- **efficient → excluded (4 placements):**
  - mistral-small-4-0-26-03: summarisation, RAG/Q&A.
  - ministral-3-3b-25-12: summarisation, RAG/Q&A.
- **New current models:**
  - claude-opus-5-6: frontier on all six.
  - gemini-4-neon: frontier on all six.
  - gpt-6.1-terra: strong on all six.

No rated placement changed.

## Judgment calls

1. **Classification/extraction and RAG/Q&A use a general index as a proxy.** No current public benchmark covers these task types for more than a handful of models. The structured-output and extraction leaderboards found list only two of them each, and the long-context and grounding results don't cover the flagships. So the Artificial Analysis Intelligence Index stands in. Because classification is usually easy, "good enough" accepts efficient models for it (see the requirement mapping below).
2. **deepseek-flash summarisation goes up to strong** (marked *). Vectara lists this exact model at 4.2% hallucination with a 99.9% answer rate. That is the lowest rate of any tiered catalog model on the board, and it outweighs its general index of 38.
3. **Unrated rather than efficient.** Older or third-party results exist for some unrated models, including archived Vals boards, mirrors of older Artificial Analysis runs and vendor model cards. They were not used because they aren't current, aren't comparable or aren't primary sources. This most affects **deepseek-v4-pro**, DeepSeek's flagship, which is rated only for code generation.
4. **Gemini 4 Carbon** is frontier for chat (LMArena #2) and agentic work (Terminal-Bench 64.14%), and strong elsewhere because its general index (55) is below the frontier threshold.
5. **Benchmark versions:** when a leaderboard listed a different version from the catalog model (for example Vectara's "gpt-6-astra"), the figure was not used.
6. **The hallucination cutoff values** (15% and 95%) are judgment calls anchored to current flagship results, as explained above.

## Which tiers meet each quality requirement

Only **rated** placements are considered. Unrated, excluded and legacy models never meet any requirement.

| Task type | Must stay frontier | Good enough is fine | Cheapest that works |
|---|---|---|---|
| Chat | frontier | frontier, strong | frontier, strong, efficient |
| Classification / extraction | frontier | frontier, strong, efficient | frontier, strong, efficient |
| Summarisation | frontier | frontier, strong | frontier, strong, efficient |
| Code generation | frontier | frontier, strong | frontier, strong |
| RAG / Q&A | frontier | frontier, strong | frontier, strong, efficient |
| Agentic / multi-step | frontier | frontier, strong | frontier, strong |

Judgment calls in this mapping:
- **Code generation and agentic work never fall to efficient,** even for "cheapest that works". On Vibe Code and Terminal-Bench, the efficient-tier models trail the leaders by 20 to 45 points. A failed agent run or broken code usually costs more than the tokens saved.
- **Classification/extraction accepts efficient models for "good enough".** These are narrow, checkable tasks, and providers position their small models for them.

## Eligible models per task and requirement

These are the current models eligible for recommendation, sorted by blended list price: (3 × input + output) / 4 per 1M tokens, a 3:1 input-to-output token mix. Every combination has at least 5 eligible models.

| Task | Requirement | Count | Eligible models (blended $/1M) |
|---|---|---|---|
| Chat | Must stay frontier | 6 | claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, gemini-4-carbon $8.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| Chat | Good enough | 9 | gpt-6.1-terra $2.00, gemini-helium $3.00, gpt-6.2-sol $4.00, claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, gemini-4-carbon $8.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| Chat | Cheapest that works | 13 | gpt-6-luna $0.20, claude-haiku-5-5 $0.20, deepseek-flash $0.525, mistral-large-4-0 $1.05, then the 9 above |
| Classification / extraction | Must stay frontier | 5 | claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| Classification / extraction | Good enough | 13 | gpt-6-luna $0.20, claude-haiku-5-5 $0.20, deepseek-flash $0.525, mistral-large-4-0 $1.05, gpt-6.1-terra $2.00, gemini-helium $3.00, gpt-6.2-sol $4.00, claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, gemini-4-carbon $8.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| Classification / extraction | Cheapest that works | 13 | same as good enough |
| Summarisation | Must stay frontier | 5 | claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| Summarisation | Good enough | 10 | deepseek-flash $0.525, gpt-6.1-terra $2.00, gemini-helium $3.00, gpt-6.2-sol $4.00, claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, gemini-4-carbon $8.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| Summarisation | Cheapest that works | 13 | gpt-6-luna $0.20, claude-haiku-5-5 $0.20, deepseek-flash $0.525, mistral-large-4-0 $1.05, then the 9 rated strong or frontier |
| Code generation | Must stay frontier | 5 | claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| Code generation | Good enough | 11 | claude-haiku-5-5 $0.20, deepseek-flash $0.525, gpt-6.1-terra $2.00, gemini-helium $3.00, gpt-6.2-sol $4.00, claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, gemini-4-carbon $8.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| Code generation | Cheapest that works | 11 | same as good enough |
| RAG / Q&A | Must stay frontier | 5 | claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| RAG / Q&A | Good enough | 9 | gpt-6.1-terra $2.00, gemini-helium $3.00, gpt-6.2-sol $4.00, claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, gemini-4-carbon $8.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| RAG / Q&A | Cheapest that works | 13 | gpt-6-luna $0.20, claude-haiku-5-5 $0.20, deepseek-flash $0.525, mistral-large-4-0 $1.05, then the 9 above |
| Agentic | Must stay frontier | 6 | claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, gemini-4-carbon $8.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| Agentic | Good enough | 10 | deepseek-flash $0.525, gpt-6.1-terra $2.00, gemini-helium $3.00, gpt-6.2-sol $4.00, claude-sonnet-5-6 $4.00, gemini-4-neon $6.00, gemini-4-carbon $8.00, claude-opus-5-6 $8.00, gpt-6.3-astra $16.00, claude-fable-5-2 $16.00 |
| Agentic | Cheapest that works | 10 | same as good enough |

No combination has fewer than 3 eligible models. Every eligible model comes from OpenAI, Anthropic, Google, Mistral (Large 4 only) or DeepSeek (Flash only). None of the Groq-hosted open-weight models is eligible anywhere, because no current benchmark rates them.
