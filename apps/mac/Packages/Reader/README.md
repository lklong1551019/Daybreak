# Reader

The paper and its screens.

**Owns**: `Paper` (what is loaded, changes waiting to be saved, offline reading), one file per screen, how
days and numbers are written, pictures, and `Theme`, the only place that names a color or a font. `Demo`
is an invented paper for `--demo` and the tests.

**Must not**: know about Drive or Google; it asks an `Account`, a `Library`, and a `SnapshotStore`. Rank or
reorder news. Send a cookie or a referrer to a paper.

**Tests**: `Paper` with the invented paper: offline, across a restart, signing out, stale news.
