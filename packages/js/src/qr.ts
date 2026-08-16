import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";
import type { RgbaImage } from "./types.js";

/**
 * QR engine: zxing-cpp compiled to WebAssembly (zxing-wasm).
 *
 * The Fayda QR is dense (version ~23, face image inside). jsQR and similar
 * pure-JS decoders fail on real card photos; zxing-cpp decodes them reliably.
 *
 * Wasm loading:
 * - Node: the .wasm binary is read from the installed package (no network).
 * - Browser: zxing-wasm's default fetches the .wasm from the jsDelivr CDN on
 *   first use. To self-host or inline it instead, call `prepareQrEngine`
 *   (re-exported from zxing-wasm) before decoding.
 */
export { prepareZXingModule as prepareQrEngine } from "zxing-wasm/reader";

let nodeSetup: Promise<void> | null = null;

async function ensureReady(): Promise<void> {
  const isNode =
    typeof window === "undefined" &&
    typeof process !== "undefined" &&
    Boolean(process.versions?.node);
  if (!isNode) return;
  nodeSetup ??= (async () => {
    const { readFile } = await import("node:fs/promises");
    const { createRequire } = await import("node:module");
    const { fileURLToPath, pathToFileURL } = await import("node:url");
    const require = createRequire(import.meta.url);
    const readerEntry = require.resolve("zxing-wasm/reader");
    // The wasm sits at dist/reader/zxing_reader.wasm; the resolved entry is
    // dist/{es,cjs}/reader/index.js.
    const wasmPath = fileURLToPath(
      new URL("../../reader/zxing_reader.wasm", pathToFileURL(readerEntry)),
    );
    const wasmBinary = (await readFile(wasmPath)).buffer as ArrayBuffer;
    prepareZXingModule({ overrides: { wasmBinary }, fireImmediately: true });
  })();
  return nodeSetup;
}

export type QrScan =
  | { status: "decoded"; texts: string[] }
  | { status: "unreadable" }
  | { status: "none" };

/** Scan raw RGBA pixels for QR codes. Returns every decoded text (a card photo can contain unrelated QRs). */
export async function scanQr(image: RgbaImage): Promise<QrScan> {
  await ensureReady();
  const results = await readBarcodes(image as unknown as ImageData, {
    formats: ["QRCode"],
    tryHarder: true,
    maxNumberOfSymbols: 4,
  });
  const texts = results.filter((r) => r.isValid && r.text.length > 0).map((r) => r.text);
  if (texts.length > 0) return { status: "decoded", texts };
  if (results.length > 0) return { status: "unreadable" };
  return { status: "none" };
}
