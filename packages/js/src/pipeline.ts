import { decodePayload } from "./parser.js";
import { grayscaleContrast, upscale } from "./pixels.js";
import { scanQr } from "./qr.js";
import type { DecodeOptions, FaydaResult, RgbaImage } from "./types.js";

/**
 * Decode a Fayda QR from raw RGBA pixels (environment-agnostic).
 *
 * Decoding a clean screenshot is trivial; the value of this pipeline is phone
 * photos of physical printed cards (glare, angle, low resolution, chat-app
 * recompression). Variants are attempted in order of increasing cost, and we
 * stop at the first decoded text that parses as a Fayda payload - not just
 * "any QR found", since other QR codes can be near the card.
 */
export async function decodeImageData(
  image: RgbaImage,
  options: DecodeOptions = {},
): Promise<FaydaResult> {
  const variants: Array<() => RgbaImage> = [
    () => image,
    () => grayscaleContrast(image),
    () => grayscaleContrast(upscale(image, 2)),
    () => grayscaleContrast(upscale(image, 3)),
  ];

  let sawAnyQr = false;
  let sawUnreadableQr = false;
  let faydaShapedFailure: FaydaResult | null = null;

  for (const makeVariant of variants) {
    const scan = await scanQr(makeVariant());
    if (scan.status === "unreadable") {
      sawUnreadableQr = true;
      continue;
    }
    if (scan.status === "none") continue;
    sawAnyQr = true;

    for (const text of scan.texts) {
      const parsed = decodePayload(text, options);
      if (parsed.ok) return parsed;
      // Fayda-shaped but unsupported version is a definitive answer, but keep
      // trying other variants in case a better read yields a supported payload.
      if (parsed.error.code === "UNSUPPORTED_VERSION") {
        faydaShapedFailure = parsed;
      }
    }
  }

  if (faydaShapedFailure !== null) return faydaShapedFailure;

  if (sawAnyQr) {
    return {
      ok: false,
      error: {
        code: "NOT_FAYDA",
        message:
          "A QR code was found but it is not a Fayda ID payload (wrong side of the card, or a different document).",
      },
    };
  }

  if (sawUnreadableQr) {
    return {
      ok: false,
      error: {
        code: "QR_UNREADABLE",
        message:
          "A QR code was detected but could not be decoded. Retake the photo closer, flatter, and with more light.",
      },
    };
  }

  return {
    ok: false,
    error: {
      code: "NO_QR_FOUND",
      message:
        "No QR code was found in the image. Retake the photo closer and with more light.",
    },
  };
}
