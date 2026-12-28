# Domain

Rules of the macOS app.

**Owns**: `Release`, how `releases.json` is read, which build is newer, the `ReleaseFeed` port.

**Must not**: import anything but Foundation.

**Tests**: include the real `releases.json` of this repository.
