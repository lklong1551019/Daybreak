import CoreGraphics
import Domain
import Foundation

/// An invented paper in memory: `--demo` on the command line, and the tests.
public actor DemoLibrary: Library {
    private(set) var contents: Contents
    private var error: LibraryError?

    public init(today: Day) {
        contents = Self.invent(today)
    }

    func fail(_ error: LibraryError?) { self.error = error }

    public func load() throws(LibraryError) -> Contents {
        if let error { throw error }
        return contents
    }

    public func save(_ changes: [ReaderChange], over known: ReaderData) throws(LibraryError) -> ReaderData {
        if let error { throw error }
        contents.reader = contents.reader.applying(changes)
        return contents.reader
    }

    private static func invent(_ today: Day) -> Contents {
        var contents = Contents()
        contents.editions = (0..<Edition.daysKept).map { age in
            // Each day leads with another story, so the days can be told apart.
            edition(today.adding(-age), Array(stories.dropFirst(age) + stories.prefix(age)))
        }
        contents.usage = contents.editions.enumerated().flatMap { age, edition in
            [("rank", 1, 14_000, 4_000), ("summarize", 2, 15_000, 5_000)].map { step, requests, input, output in
                UsageRecord(
                    day: edition.day,
                    step: step,
                    requests: requests,
                    inputTokens: input + age * 700,
                    outputTokens: output + age * 300,
                    estimatedCostUsd: Double(input * 2 + output * 10) / 1_000_000
                )
            }
        }
        contents.state = JobState(
            digestDay: today,
            report: RunReport(
                startedAt: today.start.addingTimeInterval(6.05 * 3600),
                finishedAt: today.start.addingTimeInterval(6.1 * 3600),
                sources: Source.defaults.enumerated().map { index, source in
                    RunReport.Source(id: source.id, articles: index == 2 ? 0 : 12 + index, complete: index != 2)
                }
            )
        )
        let link = WebAddress("https://example.com/compose-performance")!
        contents.reader.inbox = [
            TasteLink(url: link, want: .more),
            TasteLink(url: WebAddress("https://example.com/new")!, want: .more),
        ]
        contents.suggestions = [
            Suggestion(
                url: link,
                want: .more,
                title: "Đọc trace để tìm chỗ Compose vẽ lại thừa",
                phrases: ["Compose performance", "Perfetto", "Android"]
            )
        ]
        return contents
    }

    private static func edition(_ day: Day, _ stories: [(Topic, String, String, String, Int?)]) -> Edition {
        let items = stories.enumerated().map { index, story in
            let (topic, paper, title, summary, hue) = story
            let number = Self.stories.firstIndex { $0.2 == title }!
            let copy = Edition.Copy(sourceName: "Báo Khác", url: WebAddress("https://example.org/1")!)
            return Edition.Item(
                id: "https://example.com/\(number)",
                title: title,
                summary: summary,
                url: WebAddress("https://example.com/\(number)")!,
                sourceName: paper,
                topic: topic,
                reason: "Thuộc chủ đề bạn theo dõi",
                publishedAt: day.adding(-1).start.addingTimeInterval(TimeInterval(20 - index) * 3600),
                imageUrl: hue.flatMap { WebAddress("https://example.com/hue/\($0)") },
                alsoIn: topic == .politics ? [copy] : []
            )
        }
        return Edition(day: day, newsDay: day.adding(-1), createdAt: day.start, items: items)
    }

    private static let stories: [(Topic, String, String, String, Int?)] = [
        (
            .android, "Android Weekly", "Đọc trace để tìm chỗ Compose vẽ lại thừa trong danh sách dài",
            "Bài hướng dẫn đi từ một khung hình bị giật, lần theo trace tới tham số không ổn định, rồi sửa bằng "
                + "cách tách state xuống sâu hơn. Tác giả so sánh trước và sau trên cùng một màn hình cuộn.", 170
        ),
        (
            .politics, "Báo Mẫu", "Quốc hội bàn dự án luật mới, điểm nào còn tranh luận",
            "Hai báo cùng đưa. Tóm lại hai luồng ý kiến chính.", 20
        ),
        (
            .politics, "Báo Mẫu", "Chính phủ sắp xếp lại đầu mối quản lý, việc gì thay đổi với người dân",
            "Thủ tục gộp về một nơi, thời hạn giữ nguyên.", nil
        ),
        (
            .tech, "Tech Sample", "Chạy mô hình nhỏ ngay trên điện thoại: được gì, mất gì",
            "So sánh độ trễ, pin và quyền riêng tư.", 210
        ),
        (
            .tech, "Tech Sample", "Vì sao một dự án mã nguồn mở viết lại phần lõi bằng Rust",
            "Nhóm phát triển nêu ba lỗi bộ nhớ họ không muốn gặp lại.", nil
        ),
        (
            .science, "Khoa Học Mẫu", "Kính thiên văn nhìn lại buổi đầu của các thiên hà",
            "Dữ liệu mới khiến nhóm nghiên cứu phải chỉnh mô hình cũ.", 260
        ),
        (
            .science, "Khoa Học Mẫu", "Giấc ngủ và trí nhớ: thí nghiệm mới nói gì",
            "Mẫu còn nhỏ, nên đọc như gợi ý hơn là kết luận.", 300
        ),
        (
            .world, "Báo Mẫu", "Vòng đàm phán khí hậu kết thúc với một thỏa thuận hẹp",
            "Các bên thống nhất cách đo, chưa thống nhất ai trả tiền.", 120
        ),
    ]
}

/// Signs in without asking anybody.
public actor DemoAccount: Account {
    private var signedIn: Bool
    private let error: SignInError?

    public init(signedIn: Bool = true) {
        self.signedIn = signedIn
        error = nil
    }

    init(failing error: SignInError) {
        signedIn = false
        self.error = error
    }

    public func isSignedIn() -> Bool { signedIn }
    public func signIn() throws(SignInError) {
        if let error { throw error }
        signedIn = true
    }
    public func signOut() { signedIn = false }
}

public actor MemorySnapshotStore: SnapshotStore {
    private(set) var snapshot: Snapshot?
    public init() {}
    init(_ snapshot: Snapshot) { self.snapshot = snapshot }
    public func load() -> Snapshot? { snapshot }
    public func save(_ snapshot: Snapshot) { self.snapshot = snapshot }
    public func clear() { snapshot = nil }
}

/// Draws a hill and a sun in the color the address names.
public struct DemoPictures: PictureSource {
    public init() {}

    public func load(_ address: WebAddress, width: Int) -> CGImage? {
        guard let hue = Double(address.url.lastPathComponent) else { return nil }
        let size = CGSize(width: 480, height: 240)
        let context = CGContext(
            data: nil,
            width: 480,
            height: 240,
            bitsPerComponent: 8,
            bytesPerRow: 0,
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        )
        guard let context else { return nil }
        func fill(_ lightness: Double) {
            let wave = { (shift: Double) in lightness + 0.15 * cos((hue - shift) * .pi / 180) }
            context.setFillColor(red: wave(0), green: wave(120), blue: wave(240), alpha: 1)
        }
        fill(0.82)
        context.fill(CGRect(origin: .zero, size: size))
        fill(0.5)
        context.fillEllipse(in: CGRect(x: 288, y: 96, width: 96, height: 96))
        fill(0.3)
        context.addLines(between: [CGPoint(x: 0, y: 0), CGPoint(x: 160, y: 136), CGPoint(x: 288, y: 0)])
        context.fillPath()
        return context.makeImage()
    }
}
