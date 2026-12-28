import Domain
import Foundation

/// The offline copy: one file in the app's own folder, replaced as a whole.
public actor FileSnapshotStore: SnapshotStore {
    private let file: URL

    /// Inside the sandbox, `Library/Application Support` belongs to this app alone.
    public init() {
        self.init(folder: .applicationSupportDirectory)
    }

    init(folder: URL) {
        file = folder.appending(path: "paper.json")
    }

    /// Nil when there is none, or another build wrote it in another shape.
    public func load() -> Snapshot? {
        guard let data = try? Data(contentsOf: file) else { return nil }
        return try? FileFormat.decoder.decode(Snapshot.self, from: data)
    }

    /// A failure only costs offline reading, so it is not reported.
    public func save(_ snapshot: Snapshot) {
        guard let data = try? FileFormat.encoder.encode(snapshot) else { return }
        try? FileManager.default.createDirectory(
            at: file.deletingLastPathComponent(),
            withIntermediateDirectories: true
        )
        try? data.write(to: file, options: .atomic)
    }

    public func clear() {
        try? FileManager.default.removeItem(at: file)
    }
}
