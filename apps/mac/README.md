# mac

The macOS app. Swift 6, SwiftUI, macOS 26, no third-party code. So far a shell: its icon, an empty
main window, and the update window. Reading editions comes next (see `docs/PLAN.md`).

| Path | Role |
|---|---|
| `App/Sources` | Scenes, and the network behind `ReleaseFeed`. The only place that sees every module |
| [`Packages/Domain`](Packages/Domain/README.md) | Rules, Foundation only |
| [`Packages/Updates`](Packages/Updates/README.md) | The update window |
| `Config/Base.xcconfig` | Every build setting; the project file stays empty |

```bash
swift test --package-path apps/mac/Packages
open apps/mac/Daybreak.xcodeproj
```

Debug builds are a separate app, "Daybreak Dev", with a DEV band on the icon. Installing and
updating: [docs/RELEASE.md](../../docs/RELEASE.md). The icon is drawn by
`scripts/render-app-icon.swift`; never edit the images.
