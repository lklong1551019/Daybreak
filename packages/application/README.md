# application

What the paper does each morning, and the ports it needs for that.

**Owns**: `runMorning` and its steps (`collectNews`, `buildEdition`, `sendDigest`, `learnTaste`,
`purgeOldData`), the
instructions to the model (`rankNews`, `summarizeNews`), the daily token limit (`meteredModel`), and
every port in `ports.ts`.

**Must not**: know about Drive, Zalo, Claude, or RSS. Imports `domain`, and `zod` to check
the model's answers.

**Tests**: whole mornings against the in-memory ports in `testing/fakes.ts`.
