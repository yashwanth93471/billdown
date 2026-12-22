# Model quality tiers

The engine only recommends a cheaper model if its tier for the user's task type meets the user's quality requirement. This file is the human-readable version of [src/lib/engine/quality-tiers.ts](src/lib/engine/quality-tiers.ts). A test checks that every model in the price catalog has a tier for all six task types.

All sources were opened on 2026-12-22. Every figure below comes from the page linked next to it.

## Tiers

- **frontier**: at or near the top of current independent results for the task.
- **strong**: clearly capable but measurably behind the leaders.
- **efficient**: either well behind on the task's benchmark, or with no current public result for it.

**Rule for weak evidence:** if a model has no current result on the benchmark used for a task, it goes in the lowest tier. This makes the tool cautious about recommending models it can't vouch for.

## Evidence used per task type

| Task type | Primary evidence | Thresholds |
|---|---|---|
| Chat | [Artificial Analysis Intelligence Index](https://artificialanalysis.ai/leaderboards/models) + [LMArena text leaderboard](https://arena.ai/leaderboard/text) (Dec 21, 2026) | frontier: index ≥ 58 or LMArena top 10 · strong: index 45–57 · efficient: < 45 or not listed |
| Classification / extraction | Artificial Analysis Intelligence Index (proxy, judgment) | frontier ≥ 58 · strong 45–57 · efficient < 45 or not listed |
| Summarisation | Artificial Analysis Intelligence Index (proxy) + [Vectara hallucination leaderboard](https://github.com/vectara/hallucination-leaderboard) (2026-11-30) where it lists the exact model | frontier ≥ 58 · strong 45–57 · efficient < 45 or not listed |
| Code generation | [Vals Vibe Code Bench v1.1.1](https://www.vals.ai/benchmarks/vibe-code-v1-1-1) (62 models, updated 2026-12-21) | frontier ≥ 80% · strong 70–80% · efficient < 70% or not listed |
| RAG / Q&A | Artificial Analysis Intelligence Index (proxy, judgment) | frontier ≥ 58 · strong 45–57 · efficient < 45 or not listed |
| Agentic / multi-step | [Vals Terminal-Bench 4.1](https://www.vals.ai/benchmarks/terminal-bench-4-1) (48 models, Mini-SWE-agent harness, updated 2026-12-21) | frontier ≥ 60% · strong 40–60% · efficient < 40% or not listed |

Artificial Analysis scores are for each model's highest-scoring reasoning variant on the page ("Max", "High" or "Xhigh"). Model pages on the same site label the index v5.1.

## Placements

F = frontier, S = strong, E = efficient. Cells marked * are judgment calls, explained below.

| Model | Chat | Classification / extraction | Summarisation | Code generation | RAG / Q&A | Agentic |
|---|---|---|---|---|---|---|
| gpt-6.3-astra | F | F | F | F | F | F |
| gpt-6.2-sol | S | S | S | S | S | S |
| gpt-6-luna | E | E | E | E | E | E* |
| claude-fable-5-2 | F | F | F | F | F | F |
| claude-sonnet-5-6 | F | F | F | F | F | F |
| claude-haiku-5-5 | E | E | E | S | E | E |
| gemini-4-carbon | F | S | S | S | S | F |
| gemini-helium | S | S | S | S | S | S |
| gemini-3.5-flash-lite | E* | E* | E* | E* | E* | E* |
| mistral-large-4-0 | E | E | E | E | E | E |
| mistral-small-4-0-26-03 | E* | E* | E* | E* | E* | E* |
| ministral-3-3b-25-12 | E* | E* | E* | E* | E* | E* |
| deepseek-v4-pro | E* | E* | E* | E | E* | E* |
| deepseek-flash | E | E | S* | S | E | S |
| openai/gpt-oss-120b | E* | E* | E* | E* | E* | E* |
| openai/gpt-oss-20b | E* | E* | E* | E* | E* | E* |

## Figures behind each placement

| Model | AA Intelligence Index | LMArena text | Vals Vibe Code v1.1.1 | Vals Terminal-Bench 4.1 | Vectara hallucination |
|---|---|---|---|---|---|
| gpt-6.3-astra | 61 (Max) | #1, 1552 | 85.22% (#1) | 71.72% (#1) | not used (listed as "gpt-6-astra", version unclear) |
| gpt-6.2-sol | 54 (Max) | no score shown | 79.48% (#7) | 58.08% (#11) | not used (listed as "gpt-6-sol", version unclear) |
| gpt-6-luna | 24 (Max) | no score shown | 65.31% (#39) | not listed | not listed |
| claude-fable-5-2 | 62 (Max) | #6, 1506 | 83.52% (#2) | 66.16% (#3) | not listed |
| claude-sonnet-5-6 | 59 (Max) | not listed | 83.29% (#3) | 62.63% (#9) | not listed |
| claude-haiku-5-5 | 34 (Max) | no score shown | 76.59% (#12) | 35.86% (#30) | not listed |
| gemini-4-carbon | 55 (High) | #2, 1528 | 75.77% (#15) | 64.14% (#5) | not listed |
| gemini-helium | 55 (Xhigh) | #14, 1497 | 74.88% (#20) | 46.97% (#19) | not listed |
| gemini-3.5-flash-lite | not listed | no score shown | not listed | not listed | not listed |
| mistral-large-4-0 | 24 (High) | no score shown | 63.74% (#46) | 26.26% (#34) | not listed |
| mistral-small-4-0-26-03 | not listed | not listed | not listed | not listed | 9.5%, answer rate 85.8% |
| ministral-3-3b-25-12 | not listed | not listed | not listed | not listed | 24.2%, answer rate 74.3% |
| deepseek-v4-pro | not listed | 1459 in cost table, no rank | 64.56% (#42) | not listed (only an unversioned "DeepSeek V4") | 8.6% (unversioned "DeepSeek-V4-Pro") |
| deepseek-flash | 38 (Max) | not listed | 72.93% (#23) | 44.95% (#21) | 4.2%, answer rate 99.9% |
| openai/gpt-oss-120b | not listed | not listed | not listed | not listed | 14.2%, answer rate 99.9% |
| openai/gpt-oss-20b | not listed | not listed | not listed | not listed | not listed |

Provider positioning that supports a placement but does not set it:
- Anthropic describes Claude Haiku 5.5 as "For high-volume, latency-sensitive tasks such as classification, extraction, and routing" ([models overview](https://platform.claude.com/docs/en/about-claude/models/overview)).
- OpenAI describes GPT-6 Luna as "Our most efficient model for focused, high-volume tasks" ([models](https://developers.openai.com/api/docs/models)).

## Judgment calls

1. **Classification/extraction and RAG/Q&A use a general index as a proxy.** No current public benchmark covers these task types for more than a handful of the 16 models. The structured-output and extraction leaderboards found list only 2 of them each, and the long-context and grounding results don't cover the flagships. So the Artificial Analysis Intelligence Index stands in. Because classification is usually easy, "good enough" accepts efficient models for it (see the requirement mapping below).
2. **Summarisation uses the same proxy, with one exception: deepseek-flash goes up to strong.** Vectara's summarisation hallucination leaderboard lists this exact model (DeepSeek-V4.1-Flash) at 4.2% hallucination with a 99.9% answer rate. That is the lowest rate of any catalog model on the board, and it outweighs its general index of 38.
3. **No current score means efficient.** That covers gemini-3.5-flash-lite, mistral-small-4-0-26-03, ministral-3-3b-25-12, deepseek-v4-pro (outside code) and both gpt-oss models. Older or third-party results exist for some of them: archived Vals boards, mirrors of older Artificial Analysis runs, and vendor model cards. They weren't used because they aren't current, aren't comparable, or aren't primary sources. This most affects **deepseek-v4-pro**, DeepSeek's flagship. It is probably undervalued, but there's no current primary evidence to place it higher.
4. **GPT-6 Luna agentic:** Luna is not on Terminal-Bench 4.1, so it is efficient by rule.
5. **Gemini 4 Carbon** is frontier for chat (LMArena #2) and agentic work (Terminal-Bench 64.14%). It is strong elsewhere because its general index (55) is below the frontier threshold. On Vibe Code it scores 75.77%.
6. **Benchmark versions:** when a leaderboard listed a different version from the catalog model, such as Vectara's "gpt-6-astra", the figure was not used.

## Which tiers meet each quality requirement

| Task type | Must stay frontier | Good enough is fine | Cheapest that works |
|---|---|---|---|
| Chat | frontier | frontier, strong | frontier, strong, efficient |
| Classification / extraction | frontier | frontier, strong, efficient | frontier, strong, efficient |
| Summarisation | frontier | frontier, strong | frontier, strong, efficient |
| Code generation | frontier | frontier, strong | frontier, strong |
| RAG / Q&A | frontier | frontier, strong | frontier, strong, efficient |
| Agentic / multi-step | frontier | frontier, strong | frontier, strong |

Judgment calls in this mapping:
- **Code generation and agentic work never fall to efficient,** even for "cheapest that works". On Vibe Code and Terminal-Bench, the efficient-tier models trail the leaders by 20 to 45 points. A failed agent run or broken code usually costs more than the tokens saved, so an efficient model doesn't "work" for these tasks.
- **Classification/extraction accepts efficient models for "good enough".** These are narrow, checkable tasks, and providers position their small models for them (see the Anthropic quote above).
