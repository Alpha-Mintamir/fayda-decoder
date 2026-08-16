import { bytesToRgbaBrowser } from "./adapters/browser.js";
import { bytesToRgbaNode } from "./adapters/node.js";
import { decodeImageData } from "./pipeline.js";
import type { DecodeOptions, FaydaResult } from "./types.js";

export { decodePayload } from "./parser.js";
export { decodeImageData } from "./pipeline.js";
export { prepareQrEngine } from "./qr.js";
export type {
  DecodeOptions,
  FaydaErrorCode,
  FaydaFailure,
  FaydaFields,
  FaydaResult,
  FaydaSuccess,
  RgbaImage,
} from "./types.js";

/**
 * Decode a Fayda QR from encoded image bytes (JPEG/PNG/WebP/...).
 *
 * In the browser this uses the native codecs via canvas; in Node it uses the
 * optional peer dependency `sharp`. If you already have raw RGBA pixels (e.g.
 * from a camera frame), use `decodeImageData` instead. If you already have the
 * QR *text*, use `decodePayload`.
 */
export async function decodeImage(
  bytes: Uint8Array,
  options: DecodeOptions = {},
): Promise<FaydaResult> {
  const isBrowser = typeof createImageBitmap === "function" && typeof Blob !== "undefined";
  const rgba = isBrowser ? await bytesToRgbaBrowser(bytes) : await bytesToRgbaNode(bytes);
  return decodeImageData(rgba, options);
}
