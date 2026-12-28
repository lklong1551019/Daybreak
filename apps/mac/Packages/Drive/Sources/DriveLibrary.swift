import Domain
import Foundation

/// The paper as it is in Drive.
public struct DriveLibrary: Library {
    private let drive: DriveClient

    public init(auth: GoogleAuth) {
        self.init(auth: auth, transport: .live)
    }

    init(auth: GoogleAuth, transport: HTTPTransport) {
        drive = DriveClient(auth: auth, transport: transport)
    }

    /// One list, then every file at the same time.
    public func load() async throws(LibraryError) -> Contents {
        let files = try await drive.list().filter { $0.tags.role != "folder" }
        let texts = try await read(files)
        var contents = Contents()
        // The first file of a kind counts, as it does for the job.
        for (file, data) in zip(files, texts).reversed() {
            guard let data else { continue }
            switch file.tags.role {
            case "edition":
                if let edition = try? FileFormat.decode(Edition.self, from: data) {
                    contents.editions.removeAll { $0.day == edition.day }
                    contents.editions.append(edition)
                } else if let day = file.tags.day.flatMap(Day.init) {
                    contents.unreadable.append(day)
                }
            case "job-state":
                contents.state = try FileFormat.decode(JobState.self, from: data)
            case "usage":
                contents.usage = try FileFormat.decode(UsageFile.self, from: data).records
            case "suggestions":
                contents.suggestions = try FileFormat.decode(SuggestionsFile.self, from: data).suggestions
            case let role:
                try ReaderFile(rawValue: role)?.read(data, into: &contents.reader)
            }
        }
        contents.editions.sort { $0.day > $1.day }
        contents.unreadable = Set(contents.unreadable).subtracting(contents.editions.map(\.day)).sorted()
        return contents
    }

    public func save(
        _ changes: [ReaderChange],
        over known: ReaderData
    ) async throws(LibraryError) -> ReaderData {
        var data = known
        for file in ReaderFile.allCases {
            let own = changes.filter { ReaderFile(changedBy: $0) == file }
            if !own.isEmpty { try await save(own, to: file, updating: &data) }
        }
        return data
    }

    private func save(
        _ changes: [ReaderChange],
        to file: ReaderFile,
        updating data: inout ReaderData
    ) async throws(LibraryError) {
        let role = file.rawValue
        let existing = try await drive.list(role: role).first
        // What Drive has now, or the defaults when nobody has written the file yet.
        var fresh = ReaderData()
        if let existing, let text = try await drive.read(existing.id) { try file.read(text, into: &fresh) }
        fresh = fresh.applying(changes)
        let json = try file.write(fresh)
        if let existing {
            try await drive.update(existing.id, json)
        } else {
            try await drive.create("\(role).json", role: role, json)
        }
        file.copy(from: fresh, to: &data)
    }

    private func read(_ files: [DriveClient.File]) async throws(LibraryError) -> [Data?] {
        do {
            return try await withThrowingTaskGroup(of: (Int, Data?).self) { group in
                for (index, file) in files.enumerated() {
                    group.addTask { (index, try await drive.read(file.id)) }
                }
                return try await group.reduce(into: Array(repeating: nil, count: files.count)) { $0[$1.0] = $1.1 }
            }
        } catch {
            throw error as? LibraryError ?? .failed
        }
    }
}

/// The files the apps write, by their role in Drive.
private enum ReaderFile: String, CaseIterable {
    case sources, taste, reading, inbox

    init(changedBy change: ReaderChange) {
        self =
            switch change {
            case .sources: .sources
            case .taste: .taste
            case .reading: .reading
            case .inbox: .inbox
            }
    }

    func read(_ text: Data, into data: inout ReaderData) throws(LibraryError) {
        switch self {
        case .sources: data.sources = try FileFormat.decode(SourcesFile.self, from: text).sources
        case .taste: data.taste = try FileFormat.decode(Taste.self, from: text)
        case .reading: data.reading = try FileFormat.decode(ReadingFile.self, from: text).marks
        case .inbox: data.inbox = try FileFormat.decode(InboxFile.self, from: text).links
        }
    }

    func write(_ data: ReaderData) throws(LibraryError) -> Data {
        switch self {
        case .sources: try FileFormat.encode(SourcesFile(sources: data.sources))
        case .taste: try FileFormat.encode(data.taste)
        case .reading: try FileFormat.encode(ReadingFile(marks: data.reading))
        case .inbox: try FileFormat.encode(InboxFile(links: data.inbox))
        }
    }

    func copy(from fresh: ReaderData, to data: inout ReaderData) {
        switch self {
        case .sources: data.sources = fresh.sources
        case .taste: data.taste = fresh.taste
        case .reading: data.reading = fresh.reading
        case .inbox: data.inbox = fresh.inbox
        }
    }
}
