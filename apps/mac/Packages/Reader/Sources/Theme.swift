import AppKit
import CoreText
import SwiftUI

/// Every color and font of the reader: the theme "Rạng đông", as in `apps/web/src/theme.css`.
/// Nothing else in this module names one.
enum Theme {
    static let paper = Color(light: 0xF6F5FB, dark: 0x15162B)
    static let surface = Color(light: 0xFFFFFF, dark: 0x21223F)
    static let hover = Color(light: 0xEBEAF2, dark: 0x24253A)
    static let ink = Color(light: 0x1F1D40, dark: 0xECEAFB)
    static let inkSoft = Color(light: 0x56547A, dark: 0xACAACD)
    static let line = Color(light: 0xDCD9EA, dark: 0x34355C)
    static let rule = Color(light: 0x1F1D40, dark: 0x8A88B8)
    static let controlLine = Color(light: 0x827FA6, dark: 0x7875A3)
    static let accent = Color(light: 0xB3283F, dark: 0xFF9A7D)
    static let accentHover = Color(light: 0xBE495D, dark: 0xDA8570)
    static let onAccent = Color(light: 0xFFFFFF, dark: 0x15162B)
    static let accentSoft = Color(light: 0xFBDFDC, dark: 0x47293B)
    static let onAccentSoft = Color(light: 0x94192F, dark: 0xFFB9A3)
    static let warning = Color(light: 0x9A4A00, dark: 0xF2B155)
    // Chart colors, checked together for color blindness on both backgrounds.
    static let input = Color(light: 0x4A5BD0, dark: 0x7D8CF0)
    static let output = Color(light: 0xD1553A, dark: 0xE0704F)

    // The drawing where a story has no picture: the app icon, the same in light and dark.
    static let dusk = Color(light: 0x1F2158, dark: 0x1F2158)
    static let glowFar = Color(light: 0x383079, dark: 0x383079)
    static let glowNear = Color(light: 0x74408A, dark: 0x74408A)
    static let sun = Color(light: 0xFF8A5C, dark: 0xFF8A5C)
    static let print = Color(light: 0xFFFFFF, dark: 0xFFFFFF)

    static let nameplate = serif(64, .bold)
    static let title = serif(40, .bold)
    static let lead = serif(46, .bold)
    static let leadNarrow = serif(32, .bold)
    static let heading = serif(22, .bold)
    static let story = serif(22, .bold)
    static let savedStory = serif(20, .semibold)
    static let shortStory = serif(17, .semibold)
    static let summary = serif(18, .regular)
    static let end = serif(20, .regular)
    static let figure = sans(28, .semibold)
    static let body = sans(14.5, .regular)
    static let label = sans(14.5, .semibold)
    static let tag = sans(13, .semibold)
    static let control = sans(13.5, .medium)
    static let small = sans(13.5, .regular)

    static let controlHeight: CGFloat = 34
    static let pictureRadius: CGFloat = 14
    static let rowRadius: CGFloat = 10

    static func pictureOpacity(_ scheme: ColorScheme) -> Double { scheme == .dark ? 0.88 : 1 }

    private static func serif(_ size: CGFloat, _ weight: Typeface.Weight) -> Font {
        .custom(Typeface.serif.name(weight), fixedSize: size)
    }

    private static func sans(_ size: CGFloat, _ weight: Typeface.Weight) -> Font {
        .custom(Typeface.sans.name(weight), fixedSize: size)
    }
}

/// The fonts in this module's `Fonts` folder. Both cover Vietnamese.
enum Typeface: String {
    case serif = "Bitter"
    case sans = "BeVietnamPro"

    enum Weight: String {
        case regular = "Regular"
        case medium = "Medium"
        case semibold = "SemiBold"
        case bold = "Bold"
    }

    /// For this app only, once, before the first use.
    private static let register: Void = {
        for file in Bundle.module.urls(forResourcesWithExtension: "ttf", subdirectory: nil) ?? [] {
            CTFontManagerRegisterFontsForURL(file as CFURL, .process, nil)
        }
    }()

    func name(_ weight: Weight) -> String {
        Self.register
        return "\(rawValue)-\(weight.rawValue)"
    }
}

extension Color {
    fileprivate init(light: Int, dark: Int) {
        self.init(
            nsColor: NSColor(name: nil) { appearance in
                NSColor(hex: appearance.bestMatch(from: [.aqua, .darkAqua]) == .darkAqua ? dark : light)
            }
        )
    }
}

extension NSColor {
    fileprivate convenience init(hex: Int) {
        let part = { (shift: Int) in CGFloat((hex >> shift) & 0xFF) / 255 }
        self.init(srgbRed: part(16), green: part(8), blue: part(0), alpha: 1)
    }
}
