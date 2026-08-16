import type { RgbaImage } from "../types.js";

/** Decode encoded image bytes to raw RGBA using the browser's own codecs. */
export async function bytesToRgbaBrowser(bytes: Uint8Array): Promise<RgbaImage> {
  const blob = new Blob([bytes as unknown as BlobPart]);
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas =
      typeof OffscreenCanvas !== "undefined"
        ? new OffscreenCanvas(bitmap.width, bitmap.height)
        : (() => {
            const c = document.createElement("canvas");
            c.width = bitmap.width;
            c.height = bitmap.height;
            return c;
          })();
    const ctx = canvas.getContext("2d") as
      | CanvasRenderingContext2D
      | OffscreenCanvasRenderingContext2D
      | null;
    if (ctx === null) throw new Error("fayda-decoder: could not create a 2d canvas context");
    ctx.drawImage(bitmap, 0, 0);
    const imageData = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    return { data: imageData.data, width: imageData.width, height: imageData.height };
  } finally {
    bitmap.close();
  }
}
