// Separa o atleta do fundo no quadro congelado e mede o rosto. Usa o Vision do macOS, tudo no próprio computador.
// uso: recorte quadro.png saida.png x-do-rosto(0 a 1) [x-inicial x-final da segunda máscara]
import AppKit
import CoreImage
import Vision
let a = CommandLine.arguments, alvo = Double(a[3])!
let ci = CIImage(contentsOf: URL(fileURLWithPath: a[1]))!
let ctx = CIContext(), cg = ctx.createCGImage(ci, from: ci.extent)!
let h = VNImageRequestHandler(cgImage: cg)
let rostos = VNDetectFaceRectanglesRequest(), pessoas = VNGeneratePersonInstanceMaskRequest()
try h.perform([rostos, pessoas])
let r = (rostos.results ?? []).filter { abs($0.boundingBox.midX - alvo) < 0.2 }.max { $0.boundingBox.height < $1.boundingBox.height }!.boundingBox
let obs = pessoas.results!.first!
// Qual das pessoas é o dono desse rosto.
let m = obs.instanceMask; CVPixelBufferLockBaseAddress(m, .readOnly)
let mw = CVPixelBufferGetWidth(m), mh = CVPixelBufferGetHeight(m), passo = CVPixelBufferGetBytesPerRow(m)
let base = CVPixelBufferGetBaseAddress(m)!.assumingMemoryBound(to: UInt8.self)
var votos: [Int: Int] = [:]
for i in 0..<20 { for j in 0..<20 {
  let x = Int((r.minX + r.width * (Double(i) + 0.5) / 20) * Double(mw)), y = Int((1 - r.minY - r.height * (Double(j) + 0.5) / 20) * Double(mh))
  let v = Int(base[min(mh - 1, max(0, y)) * passo + min(mw - 1, max(0, x))]); if v > 0 { votos[v, default: 0] += 1 } } }
CVPixelBufferUnlockBaseAddress(m, .readOnly)
let dono = votos.max { $0.value < $1.value }!.key
var masc = CIImage(cvPixelBuffer: try obs.generateScaledMaskForImage(forInstances: IndexSet(integer: dono), from: h))
// Quando o atleta está sozinho nessa faixa da tela, soma a segunda máscara: fecha os buracos de cabos e sombras.
if a.count > 5, let x0 = Double(a[4]), let x1 = Double(a[5]) {
  let s = VNGeneratePersonSegmentationRequest(); s.qualityLevel = .accurate; s.outputPixelFormat = kCVPixelFormatType_OneComponent8
  try h.perform([s])
  let b = CIImage(cvPixelBuffer: s.results!.first!.pixelBuffer), e = ci.extent
  let grande = b.transformed(by: CGAffineTransform(scaleX: e.width / b.extent.width, y: e.height / b.extent.height))
    .cropped(to: CGRect(x: e.width * x0, y: 0, width: e.width * (x1 - x0), height: e.height)).composited(over: CIImage(color: .black).cropped(to: e))
  masc = grande.applyingFilter("CIMaximumCompositing", parameters: ["inputBackgroundImage": masc])
}
let fora = ci.applyingFilter("CIBlendWithMask", parameters: ["inputBackgroundImage": CIImage(color: .clear).cropped(to: ci.extent), "inputMaskImage": masc])
try ctx.writePNGRepresentation(of: fora, to: URL(fileURLWithPath: a[2]), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
print(String(format: "{\"x\":%.4f,\"y\":%.4f,\"h\":%.4f}", r.midX, 1 - r.midY, r.height))
