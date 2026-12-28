# mac

The macOS app: the same screens as the web app, plus reading offline and an update window. Swift 6,
SwiftUI, macOS 26, no third-party code.

| Path | Role |
|---|---|
| `App/Sources` | Scenes, menus, and the network behind `ReleaseFeed`. The only place that sees every module |
| [`Packages/Domain`](Packages/Domain/README.md) | Rules, Foundation only |
| [`Packages/Drive`](Packages/Drive/README.md) | Google sign-in, Drive, the copy for offline reading |
| [`Packages/Reader`](Packages/Reader/README.md) | The paper and its screens |
| [`Packages/Updates`](Packages/Updates/README.md) | The update window |
| `Config/Base.xcconfig` | Every build setting; the project file stays empty |
| `Config/Secrets.xcconfig` | The Google client id, ignored by git; see [docs/SETUP.md](../../docs/SETUP.md#6-macos-app) |

```bash
swift test --package-path apps/mac/Packages
open apps/mac/Daybreak.xcodeproj
open -a Daybreak --args --demo    # an invented paper, no account
```

Debug builds are a separate app, "Daybreak Dev", with a DEV band on the icon. Installing and
updating: [docs/RELEASE.md](../../docs/RELEASE.md). The icon is drawn by
`scripts/render-app-icon.swift`; never edit the images.
