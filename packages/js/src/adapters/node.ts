import type { RgbaImage } from "../types.js";

/**
 * Decode encoded image bytes (JPEG/PNG/WebP/...) to raw RGBA using sharp.
 * sharp is an optional peer dependency: only needed for decodeImage() in Node.
 */
export async function bytesToRgbaNode(bytes: Uint8Array): Promise<RgbaImage> {
  let sharp: typeof import("sharp");
  try {
    sharp = (await import("sharp")).default as unknown as typeof import("sharp");
  } catch {
    throw new Error(
      "fayda-decoder: decodeImage() in Node requires the optional peer dependency 'sharp'. " +
        "Install it with `npm install sharp`, or decode the QR yourself and use decodePayload().",
    );
  }

  const { data, info } = await sharp(bytes)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return {
    data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength),
    width: info.width,
    height: info.height,
  };
}
