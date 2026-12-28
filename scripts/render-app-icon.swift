// Renders the app icon: AppIcon (Release), AppIconDev (Debug, with a DEV band), and the
// picture in the README. Change the drawing here, then run from the repository root:
//
//   swift scripts/render-app-icon.swift
//
// The sun comes up behind the morning paper. Drawn on the macOS grid: 1024 px canvas, 824 px body.
import AppKit

let canvas: CGFloat = 1024
let catalog = URL(filePath: "apps/mac/App/Sources/Assets.xcassets")

func color(_ hex: UInt32, _ alpha: CGFloat = 1) -> CGColor {
    CGColor(
        red: CGFloat((hex >> 16) & 0xFF) / 255,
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
        space: CGColorSpaceCreateDeviceRGB(),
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

func drawSky(_ ctx: CGContext) {
    let colors = [color(0x0B4F4A), color(0x17857A)] as CFArray
    let sky = CGGradient(colorsSpace: nil, colors: colors, locations: nil)!
    ctx.drawLinearGradient(sky, start: CGPoint(x: 0, y: 924), end: CGPoint(x: 0, y: 100), options: [])
}

func drawSun(_ ctx: CGContext) {
    let center = CGPoint(x: 512, y: canvas - 470)
    ctx.setLineCap(.round)
    ctx.setLineWidth(34)
    ctx.setStrokeColor(color(0xFFC857))
    for degrees in stride(from: 18.0, through: 162.0, by: 28.8) {
        let angle = degrees * .pi / 180
        ctx.move(to: CGPoint(x: center.x + cos(angle) * 232, y: center.y + sin(angle) * 232))
        ctx.addLine(to: CGPoint(x: center.x + cos(angle) * 288, y: center.y + sin(angle) * 288))
    }
    ctx.strokePath()
    fill(ctx, CGRect(x: center.x - 180, y: center.y - 180, width: 360, height: 360), radius: 180, color(0xFFB52E))
}

func drawPaper(_ ctx: CGContext) {
    let ink = color(0x14181C)
    let text = color(0x14181C, 0.32)
    withShadow(ctx, blur: 36, 0.4) { fill(ctx, rect(232, 470, 560, 520), radius: 32, color(0xFFFFFF)) }
    fill(ctx, rect(288, 528, 448, 56), radius: 12, ink)
    fill(ctx, rect(288, 624, 206, 150), radius: 12, color(0x0F6A62))
    for line in 0..<3 {
        fill(ctx, rect(530, 624 + CGFloat(line) * 58, line == 2 ? 140 : 206, 30), radius: 15, text)
    }
    fill(ctx, rect(288, 812, 448, 30), radius: 15, text)
    fill(ctx, rect(288, 870, 448, 30), radius: 15, text)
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
    drawSky(ctx)
    drawSun(ctx)
    drawPaper(ctx)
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
