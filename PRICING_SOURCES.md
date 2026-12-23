# Pricing sources

Every price in [src/lib/pricing/catalog.ts](src/lib/pricing/catalog.ts), with the official page it came from. All prices are USD standard list prices per 1M tokens. Every page was opened on 2026-12-22, and every price was compared a second time against a fresh load of its pricing page. Values a provider does not document are `null` in the data and marked "not documented" here.

How the lineups were chosen: for each provider I opened the official models page and included every current general-purpose text model. Two providers publish only two current priced models, as noted under each.

**Legacy models** are older models still listed on an official pricing page that teams are likely to still be running. They have prices so a user can select one as their current model. They have no quality tiers, and the engine never recommends them.

**Cache lifetimes** are stored in seconds: `ttlSeconds` on each cache write price and `defaultTtlSeconds` per model. A value is `null` where the provider documents no fixed lifetime, and the provider's wording is kept as a note. Values used: Anthropic 5m = 300 and 1h = 3,600 (default 300). OpenAI GPT-5.6 and later 30m = 1,800 and 12h = 43,200 (default 1,800). GPT-5.5 and GPT-4.1 `null`: "24h" retention "typically keeps entries available for around 30 minutes and can retain them for up to 24 hours", so 24 hours is only a maximum. GPT-4o mini `null` ("in_memory": "typically remain active for around 5 to 10 minutes of inactivity, up to one hour"). Groq 7,200 ("expires after 2 hours without use"). Google implicit caching, Mistral and DeepSeek `null`.

**Cache activation** (`cache.activation` in the data) records whether caching starts on its own (`automatic`), needs a request parameter (`opt-in`) or is not documented (`null`). The engine uses it to decide whether "already caching" starts switched on. Checked 2026-12-23:
- OpenAI, all models: automatic. "Prompt caching is enabled by default for supported OpenAI models." The guide does not list the supported models; GPT-4o mini is treated as supported because the pricing page lists a cached-input price for it — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-23
- Anthropic, all models: opt-in. "Messages API: Opt in with `cache_control`, at the top level or on blocks." The page's "automatic caching" also needs a top-level `cache_control` field — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-23
- Google, all models: automatic. "Implicit caching is enabled by default on all Gemini 2.5 and newer models." — https://aistudio.google.com/docs/caching — checked 2026-12-23
- Mistral, all models: `null`. The page says "Set the same prompt_cache_key on requests that are likely to share a prefix" but never says whether caching happens without the key — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-23
- DeepSeek, both models: automatic. "Context Caching on Disk Technology is enabled by default for all users" — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-23
- Groq, both models: automatic. "Prompt caching works automatically on all your API requests with no code changes required and no additional fees." — https://console.groq.com/docs/prompt-caching — checked 2026-12-23

**Dated prices** (`priceChanges` in the data) are published future prices with an effective date. `priceAt(model, date)` applies every change dated on or before `date`. Two are in the data, listed under Google below.

## OpenAI
Lineup: https://developers.openai.com/api/docs/models lists four current models (GPT-6.3 Astra, GPT-6.2 Sol, GPT-6.1 Terra, GPT-6 Luna) and nothing smaller than Luna. All four are included.
- gpt-6.3-astra: input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6.3-astra prompt caching: write $10.00 (30m) or $20.00 (12h) / read $0.40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6.3-astra batch: input $4.00 / output $20.00 / cached input $0.20 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6.3-astra long context (>272,000 input tokens): input $16.00 / output $60.00 / cached input $0.80 / write $20.00 (30m) or $40.00 (12h); batch input $8.00 / output $30.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6.2-sol: input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6.2-sol prompt caching: write $2.50 (30m) or $5.00 (12h) / read $0.10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6.2-sol batch: input $1.00 / output $5.00 / cached input $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6.2-sol long context (>272,000 input tokens): input $4.00 / output $15.00 / cached input $0.20 / write $5.00 (30m) or $10.00 (12h); batch input $2.00 / output $7.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6.1-terra: input $1.00 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6.1-terra prompt caching: write $1.25 (30m) or $2.50 (12h) / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6.1-terra batch: input $0.50 / output $2.50 / cached input $0.025 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6.1-terra long context (>272,000 input tokens): input $2.00 / output $7.50 / cached input $0.10 / write $2.50 (30m) or $5.00 (12h); batch input $1.00 / output $3.75 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6-luna: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6-luna prompt caching: write $0.125 (30m) or $0.25 (12h) / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6-luna batch: input $0.05 / output $0.25 / cached input $0.005 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- gpt-6-luna long context (>272,000 input tokens): input $0.20 / output $0.75 / cached input $0.02 / write $0.25 (30m) or $0.50 (12h); batch input $0.10 / output $0.375 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Cache rules: minimum 1,024 visible input tokens for GPT-5.6 and later; TTL 30m by default, 12h in the Responses API; writes are a total rate, not a surcharge; no storage charge mentioned — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-22
- Batch rules: 50% discount, 24h window. No sentence says batch and cache stack, but the Batch table lists cached input at half the standard cached price — https://developers.openai.com/api/docs/guides/batch — checked 2026-12-22
- Context window: 1,050,000 tokens for all four current models — https://developers.openai.com/api/docs/models — checked 2026-12-22
- Legacy gpt-6.2-astra: input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-6.2-astra prompt caching: write $10.00 (30m) or $20.00 (12h) / read $0.40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-6.2-astra batch: input $4.00 / output $20.00 / cached input $0.20 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-6.2-astra long context (>272,000 input tokens): input $16.00 / output $60.00 / cached input $0.80 / write $20.00 (30m) or $40.00 (12h); batch input $8.00 / output $30.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-5.5: input $5.00 / output $30.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-5.5 prompt caching: write at the normal input rate ("No additional cache-write charge") / read $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-5.5 batch: input $2.50 / output $15.00 / cached input $0.25 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-5.5 long context (>272,000 input tokens): input $10.00 / output $45.00 / cached input $1.00; batch input $5.00 / output $22.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-4.1: input $2.00 / output $8.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-4.1 prompt caching: write at the normal input rate / read $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-4.1 batch: input $1.00 / output $4.00 per 1M tokens (no batch cached-input price listed) — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-4o-mini: input $0.15 / output $0.60 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-4o-mini prompt caching: write at the normal input rate / read $0.075 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy gpt-4o-mini batch: input $0.075 / output $0.30 per 1M tokens (no batch cached-input price listed) — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Legacy cache rules: for models before GPT-5.6, "No additional cache-write charge"; GPT-5.5 supports only "24h" retention; GPT-4.1 supports "in_memory" and "24h", and "Organizations _without_ Zero Data Retention enabled default to `24h`"; GPT-4o mini is not in the 24h list; the minimum cacheable length "varies with request settings" (null) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-23
- Legacy status and context windows: gpt-6.2-astra 1,050,000; gpt-5.5 1,050,000; gpt-4.1 1,047,576 ("Status: Deprecated"); gpt-4o-mini 128,000 ("Status: Deprecated") — https://developers.openai.com/api/docs/models/gpt-6.2-astra , https://developers.openai.com/api/docs/models/gpt-5.5 , https://developers.openai.com/api/docs/models/gpt-4.1 , https://developers.openai.com/api/docs/models/gpt-4o-mini — checked 2026-12-22

## Anthropic
Lineup: https://platform.claude.com/docs/en/about-claude/models/overview lists four current models (Claude Fable 5.2, Claude Opus 5.6, Claude Sonnet 5.6, Claude Haiku 5.5). All four are included.
- claude-fable-5-2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-fable-5-2 prompt caching: write $10 (5m) or $16 (1h) / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-fable-5-2 batch: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-opus-5-6: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-opus-5-6 prompt caching: write $5 (5m) or $8 (1h) / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-opus-5-6 batch: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-sonnet-5-6: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-sonnet-5-6 prompt caching: write $2.50 (5m) or $4 (1h) / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-sonnet-5-6 batch: input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-haiku-5-5 (prompts up to 100,000 tokens): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-haiku-5-5 prompt caching (prompts up to 100,000 tokens): write $0.125 (5m) or $0.20 (1h) / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-haiku-5-5 batch (prompts up to 100,000 tokens): input $0.05 / output $0.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- claude-haiku-5-5 long context (prompts over 100,000 tokens): input $0.50 / output $2.50 / write $0.625 (5m) or $1 (1h) / read $0.05; batch input $0.25 / output $1.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Cache rules: minimum 512 tokens for all four current models; 5-minute TTL by default (refreshed on each hit), 1-hour at the higher write price; no storage charge — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-22
- Stacking: "Cache multipliers stack with other pricing modifiers, including the Batch API discount and data residency." — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Long context: Fable 5.2, Opus 5.6, Sonnet 5.6, Opus 4.8 and Sonnet 4.6 have the full 1M context at standard pricing; only Haiku 5.5 has the 100,000-token tier — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Context window: 1M tokens for all four current models — https://platform.claude.com/docs/en/about-claude/models/overview — checked 2026-12-22
- Legacy claude-opus-4-8: input $5 / output $25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Legacy claude-opus-4-8 prompt caching: write $6.25 (5m) or $10 (1h) / read $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Legacy claude-opus-4-8 batch: input $2.50 / output $12.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Legacy claude-sonnet-4-6: input $3 / output $15 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Legacy claude-sonnet-4-6 prompt caching: write $3.75 (5m) or $6 (1h) / read $0.30 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Legacy claude-sonnet-4-6 batch: input $1.50 / output $7.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Legacy claude-haiku-4-5-20251001: input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Legacy claude-haiku-4-5-20251001 prompt caching: write $1.25 (5m) or $2 (1h) / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Legacy claude-haiku-4-5-20251001 batch: input $0.50 / output $2.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Legacy cache minimums: Opus 4.8 and Sonnet 4.6 1,024 tokens; Haiku 4.5 4,096 tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-22
- Legacy IDs and context windows: `claude-opus-4-8` and `claude-sonnet-4-6` are dateless pinned IDs; Haiku 4.5 is `claude-haiku-4-5-20251001` (alias `claude-haiku-4-5`) — https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions ; context 1M, 1M and 200K — https://platform.claude.com/docs/en/about-claude/models/overview — checked 2026-12-22

## Google (Gemini API)
Lineup: https://aistudio.google.com/docs/models lists four current tiers (Carbon, Neon, Helium, 3.5 Flash-Lite). All four are included. The old `ai.google.dev/gemini-api/docs/*` URLs now 301-redirect to `aistudio.google.com/docs/*`.
- gemini-4-carbon: input $4.00 / output $20.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- gemini-4-carbon prompt caching: write at the normal input rate (no surcharge) / read $0.20 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- gemini-4-carbon batch: input $2.00 / output $10.00 / cache read $0.10 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- gemini-4-neon: input $3.00 / output $15.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- gemini-4-neon prompt caching: write at the normal input rate (no surcharge) / read $0.15 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- gemini-4-neon batch: input $1.50 / output $7.50 / cache read $0.075 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- gemini-helium: input $1.50 / output $7.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- gemini-helium prompt caching: write at the normal input rate (no surcharge) / read $0.075 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- gemini-helium batch: input $0.75 / output $3.75 / cache read $0.0375 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- gemini-3.5-flash-lite: input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- gemini-3.5-flash-lite prompt caching: write not documented / read $0.03 per 1M tokens; storage $1.00 per 1M tokens per hour — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- gemini-3.5-flash-lite batch: input $0.15 / output $1.25 / cache read $0.015 per 1M tokens; storage $1.00 per 1M tokens per hour — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- Cache rules: "Requests need at least 4,096 input tokens on Gemini 4 and Gemini 3 models"; implicit cache TTL is best-effort up to 24 hours; "Cache writes have no surcharge today"; "You pay no storage fees" for implicit caching; Gemini 4 supports implicit caching only — https://aistudio.google.com/docs/caching — checked 2026-12-22
- Dated change from 2027-01-12: "Starting January 12, 2027, cache writes on all Gemini 4 models cost 1.25x your service tier's base input rate." In the data for gemini-4-carbon (write $5.00) and gemini-4-neon (write $3.75). Writes can be turned off per request, which pays the 1.0x base rate but creates no cache. "Batch jobs are not part of this change and continue to use free implicit caching", so the batch write price stays at the batch input rate — https://aistudio.google.com/docs/caching — checked 2026-12-23
- Not applied to gemini-helium: neither the caching page nor https://aistudio.google.com/docs/models/gemini-helium calls Helium a Gemini 4 model (its ID has no "4"). TODO-HUMAN: confirm whether Gemini Helium is a Gemini 4 model — checked 2026-12-23
- Stacking: "Gemini 4, Gemini 3.8 Flash, and Gemini 3.6 Flash apply their full discount across Standard, Flex, Batch, and Priority tiers." For 3.5 Flash-Lite, stacking is shown only by the listed batch cache price — https://aistudio.google.com/docs/caching — checked 2026-12-22
- Batch rules: "Batch API usage is priced at 50% of the standard interactive API cost" — https://aistudio.google.com/docs/batch-api — checked 2026-12-22
- Context window: 1,048,576 tokens for all four current models — https://aistudio.google.com/docs/models/gemini-4-carbon , https://aistudio.google.com/docs/models/gemini-4-neon , https://aistudio.google.com/docs/models/gemini-helium , https://aistudio.google.com/docs/models/gemini-3.5-flash-lite — checked 2026-12-22
- Legacy gemini-3.8-flash: input $0.75 / output $3.75 per 1M tokens, listed "through December 31, 2026"; dated change from 2027-01-01: input $1.50 / output $7.50 — https://aistudio.google.com/docs/pricing — checked 2026-12-23
- Legacy gemini-3.8-flash prompt caching: write not documented / read $0.075 per 1M tokens (from 2027-01-01: $0.15); storage $0.50 per 1M tokens per hour (from 2027-01-01: $1.00) — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- Legacy gemini-3.8-flash batch: input $0.375 / output $1.875 / cache read $0.0375 per 1M tokens (from 2027-01-01: $0.75 / $3.75 / $0.075) — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- Legacy gemini-3.1-flash-lite: input $0.25 / output $1.50 per 1M tokens (text/image/video; audio input $0.50) — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- Legacy gemini-3.1-flash-lite prompt caching: write not documented / read $0.025 per 1M tokens (audio $0.05); storage $1.00 per 1M tokens per hour — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- Legacy gemini-3.1-flash-lite batch: input $0.125 / output $0.75 / cache read $0.0125 per 1M tokens; storage $0.50 per 1M tokens per hour — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- Legacy gemini-2.5-flash-lite: input $0.10 / output $0.40 per 1M tokens (text/image/video; audio input $0.30) — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- Legacy gemini-2.5-flash-lite prompt caching: write not documented / read $0.01 per 1M tokens (audio $0.03); storage $1.00 per 1M tokens per hour — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- Legacy gemini-2.5-flash-lite batch: input $0.05 / output $0.20 / cache read $0.01 per 1M tokens (the standard cache rate, so batch and cache do not stack) — https://aistudio.google.com/docs/pricing — checked 2026-12-22
- Legacy cache minimums: "at least 4,096 input tokens on Gemini 4 and Gemini 3 models, or 2,048 tokens on Gemini 2.5 models"; batch cache hits "pay the standard context caching rates" unless the model applies its discount across tiers — https://aistudio.google.com/docs/caching , https://aistudio.google.com/docs/batch-api — checked 2026-12-22
- Legacy context windows: 1,048,576 tokens for all three; gemini-2.5-flash-lite "is not deprecated and will continue to be served until further notice" — https://aistudio.google.com/docs/models/gemini-3.8-flash , https://aistudio.google.com/docs/models/gemini-3.1-flash-lite , https://aistudio.google.com/docs/models/gemini-2.5-flash-lite — checked 2026-12-22

## Mistral
Lineup: https://docs.mistral.ai/getting-started/models/ lists Mistral Large 4 and Mistral Small 4 (GA) and the Ministral 3 family (GA). Mistral 5 Flash and Mistral 5 Nano are Public Preview, so they were not used.
- mistral-large-4-0: input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-22
- mistral-large-4-0 prompt caching: write not documented / read $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-22
- mistral-large-4-0 batch: input $0.35 / output $1.05 per 1M tokens (derived from the documented 50% discount) — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-22
- mistral-small-4-0-26-03: input $0.15 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-22
- mistral-small-4-0-26-03 prompt caching: write not documented / read not documented (the pricing table shows "-") — https://docs.mistral.ai/inference/pricing — checked 2026-12-22
- mistral-small-4-0-26-03 batch: input $0.075 / output $0.30 per 1M tokens (derived from the documented 50% discount) — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-22
- ministral-3-3b-25-12: input $0.1 / output $0.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-22
- ministral-3-3b-25-12 prompt caching: write not documented / read not documented (the pricing table shows "-") — https://docs.mistral.ai/inference/pricing — checked 2026-12-22
- ministral-3-3b-25-12 batch: input $0.05 / output $0.05 per 1M tokens (derived from the documented 50% discount) — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-22
- Cache rules: "Cached prompt tokens are billed at 10% of the model's standard input token price, unless the pricing page lists a different cached input price for that model"; "Prompts with fewer than 64 tokens don't have cache hits"; TTL and write cost not documented — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-22
- Batch rules: "Run asynchronous inference on large workloads at a 50% discount"; stacking with caching not documented — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-22
- Conflict: the marketing FAQ at https://mistral.ai/pricing says "Mistral Large is listed at $0.5 per million input tokens and $1.5 per million output tokens". The API docs table says $0.7 / $2.1 for Mistral Large 4, and the docs value is used.
- Legacy: none. The deprecated Mistral Medium 3.5 (retires 2027-04-30) and Mistral Large 3 (retires 2027-04-30) are not on the pricing page, and their model pages return 404. Magistral Medium/Small and Mistral 7B appear on the pricing page, but the models page lists only retired API IDs for them, so they cannot be selected reliably — https://docs.mistral.ai/getting-started/models/ , https://docs.mistral.ai/inference/pricing — checked 2026-12-22
- Context window: "1M" for Large 4 (https://docs.mistral.ai/models/mistral-large-4-0), "256K" for Small 4 (https://docs.mistral.ai/models/mistral-small-4-0-26-03) and Ministral 3 3B (https://docs.mistral.ai/models/ministral-3-3b-25-12), stored as 1,000,000 and 256,000 — checked 2026-12-22

## DeepSeek
Lineup: the API offers two models, `deepseek-v4-pro` and `deepseek-flash`, so there is no mid-tier. `deepseek-flash` currently runs DeepSeek-V4.1-Flash-1214 and `deepseek-v4-pro` runs DeepSeek-V4-Pro-0813 — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- deepseek-v4-pro: input $1.32 / output $3.96 per 1M tokens (peak, i.e. standard) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- deepseek-v4-pro prompt caching: write at the normal input (cache-miss) rate / read $0.044 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- deepseek-v4-pro off-peak: input $0.66 / output $1.98 / cache read $0.022 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- deepseek-flash: input $0.30 / output $1.20 per 1M tokens (peak, i.e. standard) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- deepseek-flash prompt caching: write at the normal input (cache-miss) rate / read $0.006 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- deepseek-flash off-peak: input $0.15 / output $0.60 / cache read $0.003 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- Off-peak schedule: "Peak hours are 01:00 - 04:00 and 06:00 - 10:00 UTC, Monday through Friday, excluding Chinese public holidays." All other hours are off-peak. No end date is published — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- Cache rules: on by default; cleared "usually within a few hours to a few days"; no minimum, write charge or storage charge documented — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-22
- Batch: no batch API documented on the pricing page — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- Context window: 1M for both — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- Legacy: none. The pricing page lists only the two current models; the updates log (2026-04-24 entry) said `deepseek-chat` and `deepseek-reasoner` "will be discontinued in three months (2026-07-24)" — https://api-docs.deepseek.com/updates — checked 2026-12-22

## Groq (open-weight models)
Lineup: https://console.groq.com/docs/models lists `openai/gpt-oss-120b` and `openai/gpt-oss-20b` as the only production open-weight text models with a public price, so there is no mid-tier. Llama 3.3 70B and Llama 3.1 8B are production but priced "ContactSales". https://groq.com/pricing rendered no LLM prices when fetched, so prices come from each model's docs page.
- openai/gpt-oss-120b: input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-120b — checked 2026-12-22
- openai/gpt-oss-120b prompt caching: write at the normal input rate ("provided at no additional cost") / read $0.17 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-120b — checked 2026-12-22
- openai/gpt-oss-120b batch: input $0.165 / output $0.355 per 1M tokens (derived from the documented 50% discount) — https://console.groq.com/docs/batch — checked 2026-12-22
- openai/gpt-oss-20b: input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-20b — checked 2026-12-22
- openai/gpt-oss-20b prompt caching: write at the normal input rate ("provided at no additional cost") / read $0.09 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-20b — checked 2026-12-22
- openai/gpt-oss-20b batch: input $0.085 / output $0.18 per 1M tokens (derived from the documented 50% discount) — https://console.groq.com/docs/batch — checked 2026-12-22
- Cache rules: minimum "ranging from 128 to 1024 tokens depending on the specific model used" (no per-model figure, so null); "All cached data automatically expires after 2 hours without use" (the same page elsewhere says "a few hours") — https://console.groq.com/docs/prompt-caching — checked 2026-12-22
- Batch rules: "Pricing is at a 50% cost discount compared to synchronous API pricing"; "All batch tokens are billed at the 50% batch rate regardless of cache status", so batch and cache do not stack — https://console.groq.com/docs/batch — checked 2026-12-22
- Context window: 131,072 tokens for both — https://console.groq.com/docs/models — checked 2026-12-22
- Legacy: none. Groq's other production text models (Llama 3.3 70B, Llama 3.1 8B) show "ContactSales" instead of a price — https://console.groq.com/docs/models — checked 2026-12-22

## Promotions
Gemini 3.8 Flash (legacy) has its current price plus a dated change to the 2027 price from 2027-01-01, so a report run on or after that day uses the new price. None of the other catalog models has a promotional standard price. Promotions found on the same pages that do not affect the data: OpenAI Ultrafast speed tier (ends 2027-02-28), Gemini 3.8 Flash / 3.6 Flash (through 2026-12-31). Gemini 3.6 Flash is not in the catalog.

## Second-pass check
I re-opened every pricing page above on 2026-12-22 and compared each number with a first pass made the same day. No price mismatches were found and nothing was corrected.

Prices added later on 2026-12-22 (Opus 5.6, Terra, Neon and the legacy models) were read from the official pages that day. Opus 5.6, Terra and Neon were each read twice: once in the first research pass and once when added.

On 2026-12-23 every legacy price was read a second time against a fresh load of its official pricing page: gpt-6.2-astra, gpt-5.5, gpt-4.1 and gpt-4o-mini (https://developers.openai.com/api/docs/pricing), claude-opus-4-8, claude-sonnet-4-6 and claude-haiku-4-5-20251001 (https://platform.claude.com/docs/en/about-claude/pricing), and gemini-3.8-flash, gemini-3.1-flash-lite and gemini-2.5-flash-lite (https://aistudio.google.com/docs/pricing). That covers standard, cache, batch, long-context and dated 2027 prices. Every price matched and no price changed. The same pass found two wrong cache lifetimes, both corrected: GPT-5.5 was stored as 86,400 seconds, but 24 hours is only the maximum; GPT-4.1 was described as "in_memory", but organisations without Zero Data Retention default to "24h". Both are now `null`.
