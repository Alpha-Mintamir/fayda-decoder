import type { RgbaImage } from "./types.js";

/** Cap on the long edge after upscaling, to bound memory. */
export const MAX_UPSCALED_EDGE = 4500;

/** Luma grayscale with optional linear contrast boost around mid-gray. */
export function grayscaleContrast(img: RgbaImage, contrast = 1.3): RgbaImage {
  const src = img.data;
  const out = new Uint8ClampedArray(src.length);
  for (let i = 0; i < src.length; i += 4) {
    const luma = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
    const v = (luma - 128) * contrast + 128;
    out[i] = out[i + 1] = out[i + 2] = v;
    out[i + 3] = 255;
  }
  return { data: out, width: img.width, height: img.height };
}

/**
 * Bilinear upscale. Small photos of printed cards often fail because the QR
 * finder patterns are only a few pixels wide; a plain 2-3x upscale makes them
 * resolve. The factor is clamped so the long edge stays under MAX_UPSCALED_EDGE.
 */
export function upscale(img: RgbaImage, factor: number): RgbaImage {
  const longEdge = Math.max(img.width, img.height);
  const clamped = Math.min(factor, MAX_UPSCALED_EDGE / longEdge);
  if (clamped <= 1) return img;

  const w = Math.round(img.width * clamped);
  const h = Math.round(img.height * clamped);
  const out = new Uint8ClampedArray(w * h * 4);
  const src = img.data;

  for (let y = 0; y < h; y++) {
    const sy = (y / h) * img.height - 0.5;
    const y0 = Math.max(0, Math.floor(sy));
    const y1 = Math.min(img.height - 1, y0 + 1);
    const fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = (x / w) * img.width - 0.5;
      const x0 = Math.max(0, Math.floor(sx));
      const x1 = Math.min(img.width - 1, x0 + 1);
      const fx = sx - x0;

      const i00 = (y0 * img.width + x0) * 4;
      const i10 = (y0 * img.width + x1) * 4;
      const i01 = (y1 * img.width + x0) * 4;
      const i11 = (y1 * img.width + x1) * 4;
      const o = (y * w + x) * 4;

      for (let c = 0; c < 4; c++) {
        const top = src[i00 + c] * (1 - fx) + src[i10 + c] * fx;
        const bot = src[i01 + c] * (1 - fx) + src[i11 + c] * fx;
        out[o + c] = top * (1 - fy) + bot * fy;
      }
    }
  }
  return { data: out, width: w, height: h };
}
