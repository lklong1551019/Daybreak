# Reader

The paper and its screens.

**Owns**: `Paper` (what is loaded, changes waiting to be saved, offline reading), one file per screen, how
days and numbers are written, pictures, and `Theme`, the only place that names a color or a font. Its values
are those of `apps/web/src/theme.css`: change both. `Fonts` holds Bitter and Be Vietnam Pro with their Open
Font Licenses. `Demo` is an invented paper for `--demo` and the tests.

`Paper` loads again when the reader comes back after ten minutes. Left open, it looks every ten minutes from
6 am until today's paper is there.

**Must not**: know about Drive or Google; it asks an `Account`, a `Library`, and a `SnapshotStore`. Rank or
reorder news. Send a cookie or a referrer to a paper.

**Tests**: `Paper` with the invented paper: offline, across a restart, signing out, stale news, taking a change
back. The fonts load. The window resizes without the layout feeding on its own size.
