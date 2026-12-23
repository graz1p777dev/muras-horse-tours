// Draws new pictures between video frames with the macOS frame interpolation model.
// Usage: interpolate <width> <height> <plan> < frames.bgra > frames.bgra
// The plan lists source positions, one per output frame: "12.4" lies between the frames 12 and 13.
import CoreMedia
import CoreVideo
import Foundation
import VideoToolbox

func fail(_ message: String) -> Never {
  FileHandle.standardError.write(Data((message + "\n").utf8))
  exit(1)
}

let arguments = CommandLine.arguments
guard arguments.count == 4, let width = Int(arguments[1]), let height = Int(arguments[2]),
  let text = try? String(contentsOfFile: arguments[3], encoding: .utf8)
else { fail("Usage: interpolate <width> <height> <plan>") }
let plan = text.split(whereSeparator: \.isWhitespace).compactMap { Double($0) }

guard VTFrameRateConversionConfiguration.isSupported,
  let configuration = VTFrameRateConversionConfiguration(
    frameWidth: width, frameHeight: height, usePrecomputedFlow: false,
    qualityPrioritization: .quality, revision: .revision1)
else { fail("Frame interpolation needs an Apple silicon Mac with macOS 15.4 or newer.") }

let processor = VTFrameProcessor()
do { try processor.startSession(configuration: configuration) } catch { fail("Session: \(error)") }

/// The processor works in its own pixel format; ffmpeg reads and writes plain BGRA.
var transfer: VTPixelTransferSession?
VTPixelTransferSessionCreate(allocator: nil, pixelTransferSessionOut: &transfer)

func buffer(_ attributes: [String: Any]) -> CVPixelBuffer {
  var all = attributes
  all[kCVPixelBufferWidthKey as String] = width
  all[kCVPixelBufferHeightKey as String] = height
  let format = (attributes[kCVPixelBufferPixelFormatTypeKey as String] as? [Any])?.first ?? attributes[kCVPixelBufferPixelFormatTypeKey as String]
  var out: CVPixelBuffer?
  CVPixelBufferCreate(nil, width, height, (format as? NSNumber)?.uint32Value ?? kCVPixelFormatType_32BGRA, all as CFDictionary, &out)
  guard let out else { fail("No memory for a \(width)x\(height) picture") }
  return out
}

let plain: [String: Any] = [
  kCVPixelBufferPixelFormatTypeKey as String: NSNumber(value: kCVPixelFormatType_32BGRA),
  kCVPixelBufferIOSurfacePropertiesKey as String: [String: Any](),
]

func convert(_ from: CVPixelBuffer, _ to: CVPixelBuffer) {
  guard VTPixelTransferSessionTransferImage(transfer!, from: from, to: to) == noErr else { fail("Colour conversion failed") }
}

func readFrame() -> CVPixelBuffer? {
  let picture = buffer(plain)
  CVPixelBufferLockBaseAddress(picture, [])
  defer { CVPixelBufferUnlockBaseAddress(picture, []) }
  let base = CVPixelBufferGetBaseAddress(picture)!
  let stride = CVPixelBufferGetBytesPerRow(picture)
  for row in 0..<height where fread(base + row * stride, width * 4, 1, stdin) != 1 { return nil }
  let result = buffer(configuration.sourcePixelBufferAttributes)
  convert(picture, result)
  return result
}

func writeFrame(_ frame: CVPixelBuffer) {
  let picture = buffer(plain)
  convert(frame, picture)
  CVPixelBufferLockBaseAddress(picture, .readOnly)
  defer { CVPixelBufferUnlockBaseAddress(picture, .readOnly) }
  let base = CVPixelBufferGetBaseAddress(picture)!
  let stride = CVPixelBufferGetBytesPerRow(picture)
  for row in 0..<height { fwrite(base + row * stride, width * 4, 1, stdout) }
}

func wrap(_ picture: CVPixelBuffer, _ time: Double) -> VTFrameProcessorFrame {
  VTFrameProcessorFrame(buffer: picture, presentationTimeStamp: CMTime(seconds: time, preferredTimescale: 6000))!
}

guard var current = readFrame() else { fail("No frames on standard input") }
var next = readFrame()
var index = 0
for position in plan {
  while index < Int(position), let following = next {
    current = following
    next = readFrame()
    index += 1
  }
  let phase = position - Double(index)
  guard phase > 0.01, let next else {
    writeFrame(current)
    continue
  }
  let result = buffer(configuration.destinationPixelBufferAttributes)
  guard let parameters = VTFrameRateConversionParameters(
    sourceFrame: wrap(current, Double(index)), nextFrame: wrap(next, Double(index + 1)), opticalFlow: nil,
    interpolationPhase: [Float(phase)], submissionMode: .random,
    destinationFrames: [wrap(result, position)])
  else { fail("Frame \(position) was refused") }
  let done = DispatchSemaphore(value: 0)
  processor.process(parameters: parameters) { _, error in
    if let error { fail("Frame \(position): \(error)") }
    done.signal()
  }
  done.wait()
  writeFrame(result)
}
processor.endSession()
