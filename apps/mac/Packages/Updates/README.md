# Updates

Tells the reader about a newer build, what changed, and how to install it.

**Owns**: `UpdateModel` (checks on request and every 12 hours, announces each build once) and
`UpdateView`.

**Must not**: reach the network; it asks a `ReleaseFeed`. Must not import another feature.

**Tests**: `UpdateModel` with a fake feed and no real waiting.
