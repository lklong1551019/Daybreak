import Domain
import Foundation

private let vietnamese = Locale(identifier: "vi_VN")

private func style(_ base: Date.FormatStyle = Date.FormatStyle()) -> Date.FormatStyle {
    var style = base.locale(vietnamese)
    style.timeZone = Day.timeZone
    return style
}

extension Day {
    /// `Thứ Hai, 28 tháng 12, 2026`
    var long: String { start.formatted(style().weekday(.wide).day().month(.wide).year()).capitalizedFirst }
    var weekday: String { start.formatted(style().weekday(.wide)).capitalizedFirst }
}

extension Date {
    var clock: String { formatted(style().hour(.twoDigits(amPM: .omitted)).minute(.twoDigits)) }
}

extension Int {
    /// `950`, `18K`, `1,2M`
    var asTokens: String {
        if self >= 1_000_000 {
            let millions = Double(self) / 1_000_000
            return millions.formatted(.number.precision(.fractionLength(0...1)).locale(vietnamese)) + "M"
        }
        return self >= 1000 ? "\(Int((Double(self) / 1000).rounded()))K" : String(self)
    }
}

extension Double {
    var asUsd: String { formatted(.number.precision(.fractionLength(2)).locale(vietnamese)) + " USD" }
}

extension String {
    fileprivate var capitalizedFirst: String { prefix(1).uppercased(with: vietnamese) + dropFirst() }
}

extension Topic {
    var name: String {
        switch self {
        case .android: "Android"
        case .tech: "AI và công nghệ"
        case .politics: "Chính trị trong nước"
        case .world: "Thế giới"
        case .science: "Khoa học"
        case .other: "Tin khác"
        }
    }
}
