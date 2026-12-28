// swift-tools-version: 6.2
// Dependency rule: everything depends on Domain, and nothing else on each other.
import PackageDescription

let package = Package(
    name: "DaybreakKit",
    platforms: [.macOS(.v26)],
    products: [
        .library(name: "Domain", targets: ["Domain"]),
        .library(name: "Drive", targets: ["Drive"]),
        .library(name: "Reader", targets: ["Reader"]),
        .library(name: "Updates", targets: ["Updates"]),
    ],
    targets: [
        .target(name: "Domain", path: "Domain/Sources"),
        .target(name: "Drive", dependencies: ["Domain"], path: "Drive/Sources"),
        .target(name: "Reader", dependencies: ["Domain"], path: "Reader/Sources", resources: [.process("Fonts")]),
        .target(name: "Updates", dependencies: ["Domain"], path: "Updates/Sources"),
        .testTarget(name: "DomainTests", dependencies: ["Domain"], path: "Domain/Tests"),
        .testTarget(name: "DriveTests", dependencies: ["Drive", "Domain"], path: "Drive/Tests"),
        .testTarget(name: "ReaderTests", dependencies: ["Reader", "Domain"], path: "Reader/Tests"),
        .testTarget(name: "UpdatesTests", dependencies: ["Updates", "Domain"], path: "Updates/Tests"),
    ]
)
