/// Used until the reader changes something. A test keeps these the same as the job's own defaults.
extension Source {
    public static let defaults: [Source] = [
        rss(
            "vnexpress",
            "VnExpress",
            [
                section("thoi-su", "Thời sự", .politics, "https://vnexpress.net/rss/thoi-su.rss"),
                section("the-gioi", "Thế giới", .world, "https://vnexpress.net/rss/the-gioi.rss"),
                section(
                    "khoa-hoc-cong-nghe",
                    "Khoa học công nghệ",
                    .science,
                    "https://vnexpress.net/rss/khoa-hoc-cong-nghe.rss"
                ),
                section("kinh-doanh", "Kinh doanh", .other, "https://vnexpress.net/rss/kinh-doanh.rss", enabled: false),
            ]
        ),
        rss(
            "thanhnien",
            "Thanh Niên",
            [
                section("thoi-su", "Thời sự", .politics, "https://thanhnien.vn/rss/thoi-su.rss"),
                section("the-gioi", "Thế giới", .world, "https://thanhnien.vn/rss/the-gioi.rss"),
            ]
        ),
        rss(
            "android-developers",
            "Android Developers Blog",
            [
                section("all", "Tất cả", .android, "https://android-developers.googleblog.com/feeds/posts/default")
            ]
        ),
        rss(
            "google-blog-android",
            "Google Blog, mục Android",
            [
                section("all", "Tất cả", .android, "https://blog.google/products/android/rss/")
            ]
        ),
        rss(
            "9to5google",
            "9to5Google",
            [
                section("all", "Tất cả", .android, "https://9to5google.com/feed/")
            ]
        ),
        rss(
            "android-authority",
            "Android Authority",
            [
                section("all", "Tất cả", .android, "https://www.androidauthority.com/feed/")
            ]
        ),
        Source(
            id: "hacker-news",
            name: "Hacker News",
            kind: .hackerNews,
            enabled: true,
            sections: [
                section("top", "Nổi bật", .tech)
            ]
        ),
    ]

    private static func rss(_ id: String, _ name: String, _ sections: [Section]) -> Source {
        Source(id: id, name: name, kind: .rss, enabled: true, sections: sections)
    }

    private static func section(
        _ id: String,
        _ name: String,
        _ topic: Topic,
        _ url: String? = nil,
        enabled: Bool = true
    ) -> Section {
        Section(id: id, name: name, url: url.flatMap(WebAddress.init), topic: topic, enabled: enabled)
    }
}

extension Taste {
    public static let defaults = Taste(
        topics: [.android: 3, .tech: 2, .politics: 2, .world: 1, .science: 1, .other: 0.5],
        likes: [
            "Android", "Jetpack Compose", "Kotlin", "AI", "LLM", "open source", "Quốc hội", "Chính phủ", "Thủ tướng",
            "Bộ Chính trị", "Tổng Bí thư", "Chủ tịch nước", "nghị định", "dự án luật",
        ],
        dislikes: [],
        hiddenKeywords: ["showbiz", "hoa hậu", "tai nạn", "va chạm", "giết người", "tử vong"]
    )
}
