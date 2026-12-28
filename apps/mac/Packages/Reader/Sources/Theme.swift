import AppKit
import SwiftUI

/// Every color and font of the reader. Nothing else in this module names one.
enum Theme {
    static let paper = Color(nsColor: .textBackgroundColor)
    static let line = Color(nsColor: .separatorColor)
    static let accent = Color(light: 0x0F6A62, dark: 0x5FC2B6)
    static let accentSoft = Color(light: 0xE4EDEB, dark: 0x233532)
    static let notice = Color(light: 0xFDF3E7, dark: 0x3A2E1E)
    // Chart colors, checked together for color blindness on both backgrounds.
    static let input = Color(light: 0x00897B, dark: 0x1A9E8F)
    static let output = Color(light: 0xB45309, dark: 0xC9701A)

    static let nameplate = serif(44, .bold)
    static let title = serif(30, .bold)
    static let lead = serif(30, .bold)
    static let heading = serif(20, .semibold)
    static let story = serif(17, .semibold)
    static let summary = serif(17, .regular)
    static let figure = serif(26, .semibold)
    static let body = Font.system(size: 14)
    static let label = Font.system(size: 13, weight: .semibold)
    static let small = Font.system(size: 12.5)

    static let radius: CGFloat = 4

    private static func serif(_ size: CGFloat, _ weight: Font.Weight) -> Font {
        .system(size: size, weight: weight, design: .serif)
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
