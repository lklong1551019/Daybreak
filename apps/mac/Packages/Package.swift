// swift-tools-version: 6.2
// Dependency rule: a feature depends on Domain, never on another feature.
import PackageDescription

let package = Package(
    name: "DaybreakKit",
    platforms: [.macOS(.v26)],
    products: [
        .library(name: "Domain", targets: ["Domain"]),
        .library(name: "Updates", targets: ["Updates"]),
    ],
    targets: [
        .target(name: "Domain", path: "Domain/Sources"),
        .target(name: "Updates", dependencies: ["Domain"], path: "Updates/Sources"),
        .testTarget(name: "DomainTests", dependencies: ["Domain"], path: "Domain/Tests"),
        .testTarget(name: "UpdatesTests", dependencies: ["Updates", "Domain"], path: "Updates/Tests"),
    ]
)
