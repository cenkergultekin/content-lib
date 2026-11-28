import AppKit
// Caption PNG for machines whose ffmpeg has no drawtext (lib/kurgu.ts compiles and calls it). usage: altyazi <out.png> <font.ttf|""> <line1> [line2...]  -> 1080x1920 transparent PNG, white text with black outline near the bottom
let args = CommandLine.arguments
let out = args[1]; let fontPath = args[2]; let lines = Array(args.dropFirst(3))
let W = 1080, H = 1920
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
var font = NSFont.systemFont(ofSize: 64, weight: .heavy)
if !fontPath.isEmpty, let d = CGDataProvider(filename: fontPath), let cg = CGFont(d), let n = cg.postScriptName as String?, let f = NSFont(name: n, size: 64) {
  CTFontManagerRegisterGraphicsFont(cg, nil); font = NSFont(name: n, size: 64) ?? f }
let para = NSMutableParagraphStyle(); para.alignment = .center
for (i, line) in lines.enumerated() {
  let y = CGFloat(H) * 0.24 + CGFloat(lines.count - 1 - i) * 80 - 40 // same place as drawtext y=h*0.76 (flipped)
  let rect = NSRect(x: 40, y: y, width: CGFloat(W - 80), height: 90)
  let stroke: [NSAttributedString.Key: Any] = [.font: font, .paragraphStyle: para, .strokeColor: NSColor.black, .strokeWidth: 12, .foregroundColor: NSColor.black]
  let fill: [NSAttributedString.Key: Any] = [.font: font, .paragraphStyle: para, .foregroundColor: NSColor.white]
  (line as NSString).draw(in: rect, withAttributes: stroke)
  (line as NSString).draw(in: rect, withAttributes: fill)
}
NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out))
