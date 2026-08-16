import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { decodeImage } from "../src/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const vectorsPath = join(here, "..", "..", "..", "testdata", "vectors.json");
const { vectors } = JSON.parse(readFileSync(vectorsPath, "utf8")) as {
  vectors: Array<{ name: string; payload: string }>;
};
const validPayload = vectors.find((v) => v.name.startsWith("valid v4, latin"))!.payload;

async function payloadToQrPng(payload: string, scale: number): Promise<Buffer> {
  return QRCode.toBuffer(payload, {
    errorCorrectionLevel: "L",
    scale,
    margin: 4,
    type: "png",
  });
}

describe("decodeImage", () => {
  it("decodes a clean QR image", async () => {
    const png = await payloadToQrPng(validPayload, 6);
    const result = await decodeImage(new Uint8Array(png), { includeFace: true });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.fields.full_name).toBe("Abebe Kebede Alemu");
      expect(result.fields.face?.format).toBe("webp");
    }
  });

  it("decodes a small low-resolution image via the upscale path", async () => {
    const png = await payloadToQrPng(validPayload, 6);
    const meta = await sharp(png).metadata();
    // Shrink so modules are ~1.5px wide, then re-encode as JPEG to simulate
    // chat-app recompression of a photographed card.
    const small = await sharp(png)
      .resize({ width: Math.round((meta.width ?? 600) * 0.28) })
      .jpeg({ quality: 80 })
      .toBuffer();
    const result = await decodeImage(new Uint8Array(small));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.fields.fan).toBe("6140123412341234");
  });

  it("returns NO_QR_FOUND for an image without a QR", async () => {
    const blank = await sharp({
      create: { width: 400, height: 300, channels: 3, background: { r: 240, g: 240, b: 240 } },
    })
      .png()
      .toBuffer();
    const result = await decodeImage(new Uint8Array(blank));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("NO_QR_FOUND");
  });

  it("returns NOT_FAYDA for a QR that is not a Fayda payload", async () => {
    const png = await payloadToQrPng("https://example.com/unrelated", 8);
    const result = await decodeImage(new Uint8Array(png));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("NOT_FAYDA");
  });
});
