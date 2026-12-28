# application

What the paper does each morning, and the ports it needs for that.

**Owns**: `runMorning` and its steps (`collectNews`, `buildEdition`, `sendDigest`, `purgeOldData`),
and every port in `ports.ts`.

**Must not**: know about Drive, Zalo, Claude, or RSS. Imports `domain` only.

**Tests**: whole mornings against the in-memory ports in `testing/fakes.ts`.
