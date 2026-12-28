import Domain
import ImageIO
import SwiftUI

public protocol PictureSource: Sendable {
    /// A picture of at most `width` pixels, or nil when there is none to show.
    func load(_ address: WebAddress, width: Int) async -> CGImage?
}

extension EnvironmentValues {
    @Entry public var pictures: any PictureSource = PictureLoader.shared
}

/// Pictures straight from the papers: no cookies, no referrer, nothing written to disk.
actor PictureLoader: PictureSource {
    static let shared = PictureLoader()

    private let session: URLSession
    private let cache = NSCache<NSString, CGImage>()

    init() {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.httpCookieStorage = nil
        configuration.urlCache = nil
        configuration.timeoutIntervalForRequest = 20
        session = URLSession(configuration: configuration)
        cache.countLimit = 60
    }

    func load(_ address: WebAddress, width: Int) async -> CGImage? {
        let key = "\(width) \(address.text)" as NSString
        if let known = cache.object(forKey: key) { return known }
        // macOS refuses plain http, and most papers answer on both.
        var parts = URLComponents(url: address.url, resolvingAgainstBaseURL: false)
        parts?.scheme = "https"
        guard let url = parts?.url, let (data, response) = try? await session.data(from: url),
            (response as? HTTPURLResponse)?.statusCode == 200,
            let picture = Self.decode(data, width: width)
        else { return nil }
        cache.setObject(picture, forKey: key)
        return picture
    }

    /// Papers send pictures far larger than they are shown; decoding to size saves most of the memory.
    static func decode(_ data: Data, width: Int) -> CGImage? {
        guard let source = CGImageSourceCreateWithData(data as CFData, nil) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceShouldCacheImmediately: true,
            kCGImageSourceThumbnailMaxPixelSize: width,
        ]
        return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
    }
}

/// Fills the width it is given. Without a picture, or when it fails, it takes no room.
struct Picture: View {
    let address: WebAddress?
    var ratio: CGFloat = 16 / 9
    var pixels = 800
    /// While the story is pointed at.
    var isZoomed = false
    /// Once the story is read.
    var isFaded = false

    @Environment(\.pictures) private var pictures
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var image: CGImage?
    @State private var hasFailed = false

    var body: some View {
        if let address, !hasFailed {
            Theme.accentSoft
                .aspectRatio(ratio, contentMode: .fit)
                .overlay {
                    if let image {
                        Image(decorative: image, scale: 1)
                            .resizable()
                            .scaledToFill()
                            .scaleEffect(isZoomed && !reduceMotion ? 1.035 : 1)
                            .animation(.smooth(duration: 0.45), value: isZoomed)
                    }
                }
                .clipShape(.rect(cornerRadius: Theme.pictureRadius))
                .opacity(isFaded ? 0.6 : Theme.pictureOpacity(colorScheme))
                .animation(.easeOut(duration: 0.22), value: isFaded)
                .accessibilityHidden(true)
                .task(id: address) {
                    image = await pictures.load(address, width: pixels)
                    hasFailed = image == nil && !Task.isCancelled
                }
        }
    }
}
