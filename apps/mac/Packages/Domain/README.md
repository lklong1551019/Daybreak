# Domain

Rules of the macOS app.

**Owns**: the paper as the files in Drive describe it, each change the reader can make (`ReaderChange`) and
what it does, page layout, token totals, `Release`, and the ports: `Library`, `Account`, `SnapshotStore`,
`ReleaseFeed`.

**Must not**: import anything but Foundation. Leave a change that means "toggle": a change may be applied
more than once.

**Tests**: mirror `packages/domain`. The default sources and taste are compared with the job's own in
`Drive/Tests`. Releases are read from the real `releases.json`.
