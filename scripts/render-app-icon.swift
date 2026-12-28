// Renders the app icon: AppIcon (Release), AppIconDev (Debug, with a DEV band), and the
// picture in the README. Change the drawing here, then run from the repository root:
//
//   swift scripts/render-app-icon.swift
//
// The sun rises out of the lines of the paper. Drawn on the macOS grid: 1024 px canvas, 824 px body.
import AppKit

let canvas: CGFloat = 1024
let catalog = URL(filePath: "apps/mac/App/Sources/Assets.xcassets")

func color(_ hex: UInt32, _ alpha: CGFloat = 1) -> CGColor {
    CGColor(
        srgbRed: CGFloat((hex >> 16) & 0xFF) / 255,
        green: CGFloat((hex >> 8) & 0xFF) / 255,
        blue: CGFloat(hex & 0xFF) / 255,
        alpha: alpha
    )
}

func bitmap(_ pixels: Int) -> CGContext {
    CGContext(
        data: nil,
        width: pixels,
        height: pixels,
        bitsPerComponent: 8,
        bytesPerRow: 0,
        space: CGColorSpace(name: CGColorSpace.sRGB)!,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!
}

/// Measured from the top left, unlike CoreGraphics.
func rect(_ x: CGFloat, _ y: CGFloat, _ width: CGFloat, _ height: CGFloat) -> CGRect {
    CGRect(x: x, y: canvas - y - height, width: width, height: height)
}

func fill(_ ctx: CGContext, _ rect: CGRect, radius: CGFloat = 0, _ color: CGColor) {
    ctx.addPath(CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil))
    ctx.setFillColor(color)
    ctx.fillPath()
}

func withShadow(_ ctx: CGContext, blur: CGFloat, _ alpha: CGFloat, draw: () -> Void) {
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -14), blur: blur, color: color(0x001512, alpha))
    draw()
    ctx.restoreGState()
}

/// Two glows and the sun, cut by the horizon, over three lines of text.
func drawHorizon(_ ctx: CGContext) {
    fill(ctx, rect(100, 100, 824, 824), color(0x1F2158))
    let center = CGPoint(x: 512, y: canvas - 556)
    for (radius, hex) in [(372, 0x383079), (296, 0x74408A), (216, 0xFF8A5C)] as [(CGFloat, UInt32)] {
        ctx.addArc(center: center, radius: radius, startAngle: 0, endAngle: .pi, clockwise: false)
        ctx.closePath()
        ctx.setFillColor(color(hex))
        ctx.fillPath()
    }
    for (line, width) in [632, 472, 312].enumerated() {
        let (x, y) = (512 - CGFloat(width) / 2, 596 + CGFloat(line) * 96)
        fill(ctx, rect(x, y, CGFloat(width), 56), radius: 28, color(0xFFFFFF))
    }
}

func drawDevBand(_ ctx: CGContext) {
    let band = rect(100, 762, 824, 162)
    fill(ctx, band, color(0xF59E0B))
    let label = NSAttributedString(
        string: "DEV",
        attributes: [.font: NSFont.systemFont(ofSize: 104, weight: .bold), .foregroundColor: NSColor.black, .kern: 14]
    )
    let line = CTLineCreateWithAttributedString(label)
    let bounds = CTLineGetImageBounds(line, ctx)
    ctx.textPosition = CGPoint(x: band.midX - bounds.midX, y: band.midY - bounds.midY)
    CTLineDraw(line, ctx)
}

func drawIcon(dev: Bool) -> CGImage {
    let ctx = bitmap(Int(canvas))
    let body = CGPath(roundedRect: rect(100, 100, 824, 824), cornerWidth: 186, cornerHeight: 186, transform: nil)
    withShadow(ctx, blur: 30, 0.28) {
        ctx.addPath(body)
        ctx.fillPath()
    }
    ctx.addPath(body)
    ctx.clip()
    drawHorizon(ctx)
    if dev { drawDevBand(ctx) }
    return ctx.makeImage()!
}

func write(_ image: CGImage, pixels: Int, to url: URL) {
    let ctx = bitmap(pixels)
    ctx.interpolationQuality = .high
    ctx.draw(image, in: CGRect(x: 0, y: 0, width: pixels, height: pixels))
    let file = CGImageDestinationCreateWithURL(url as CFURL, "public.png" as CFString, 1, nil)!
    CGImageDestinationAddImage(file, ctx.makeImage()!, nil)
    guard CGImageDestinationFinalize(file) else { fatalError("could not write \(url.path())") }
}

/// The ten images macOS asks for.
func writeIconSet(_ name: String, _ icon: CGImage) throws {
    let folder = catalog.appending(path: "\(name).appiconset")
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    var images: [[String: String]] = []
    for points in [16, 32, 128, 256, 512] {
        for scale in [1, 2] {
            let file = "icon_\(points)x\(points)\(scale == 2 ? "@2x" : "").png"
            write(icon, pixels: points * scale, to: folder.appending(path: file))
            images.append(["filename": file, "idiom": "mac", "scale": "\(scale)x", "size": "\(points)x\(points)"])
        }
    }
    let contents: [String: Any] = ["images": images, "info": ["author": "xcode", "version": 1]]
    let json = try JSONSerialization.data(withJSONObject: contents, options: [.prettyPrinted, .sortedKeys])
    try json.write(to: folder.appending(path: "Contents.json"))
}

let icon = drawIcon(dev: false)
try writeIconSet("AppIcon", icon)
try writeIconSet("AppIconDev", drawIcon(dev: true))
write(icon, pixels: 256, to: URL(filePath: "docs/icon.png"))
print("rendered")
