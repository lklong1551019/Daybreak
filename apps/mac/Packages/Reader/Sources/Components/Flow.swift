import SwiftUI

/// Puts views side by side and starts a new line when one does not fit.
struct Flow: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let places = place(subviews, width: proposal.width ?? .infinity)
        return CGSize(width: places.map(\.maxX).max() ?? 0, height: places.map(\.maxY).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (subview, place) in zip(subviews, place(subviews, width: bounds.width)) {
            let corner = CGPoint(x: bounds.minX + place.minX, y: bounds.minY + place.minY)
            subview.place(at: corner, proposal: ProposedViewSize(place.size))
        }
    }

    private func place(_ subviews: Subviews, width: CGFloat) -> [CGRect] {
        var corner = CGPoint.zero
        var lineHeight: CGFloat = 0
        return subviews.map { subview in
            let size = subview.sizeThatFits(ProposedViewSize(width: width, height: nil))
            if corner.x > 0, corner.x + size.width > width {
                corner = CGPoint(x: 0, y: corner.y + lineHeight + spacing)
                lineHeight = 0
            }
            defer {
                corner.x += size.width + spacing
                lineHeight = max(lineHeight, size.height)
            }
            return CGRect(origin: corner, size: size)
        }
    }
}
