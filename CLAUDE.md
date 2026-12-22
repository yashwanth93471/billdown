# CLAUDE.md

Permanent rules for every session on this project.

## Start of every session
- Re-read `docs/BRIEF.md` (the spec; its filenames, formats and limits are mandatory) and `BUILD_LOG.md`.

## Honesty
- Never invent prices, benchmarks, quotes, interviews, hours, bugs or test results.
- If something is unverified, write `TODO-HUMAN: <what is needed>` and tell the user.

## Git
- Never backdate, amend dates or rewrite git history.
- Commit as each unit of work is finished, using Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, `ci:`) with specific messages. Never "update" or "wip".
- Never commit secrets. Commit `.env.example` with variable names only.
- Lint, type-check and tests must pass before every push. After pushing, confirm that CI is green.

## Code
- Strict TypeScript, no `any`, small pure functions, no dead code, no comments that restate code.
- Cost calculation and recommendations are deterministic code. The LLM is used only for intake.

## Build log
- Record every ambiguity and the assumption made in `BUILD_LOG.md`.
- End of day: ask the user for actual hours, what they learned and where they got stuck. Then write that day's entry in the exact format from the brief. Do not guess their answers.
