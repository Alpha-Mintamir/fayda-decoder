/** Cross-environment (Node + browser) base64 helpers. */

declare const Buffer: any;

const hasBuffer = typeof Buffer !== "undefined" && typeof Buffer.from === "function";

/**
 * Strict base64url decode (`-_` alphabet, padding optional).
 * Returns null if the input is not valid base64url.
 */
export function base64UrlDecode(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9\\-_]+={0,2}$/.test(input)) return null;
  let b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const rem = b64.length % 4;
  if (rem === 1) return null;
  if (rem > 0) b64 += "=".repeat(4 - rem);
  try {
    if (hasBuffer) {
      const buf = Buffer.from(b64, "base64");
      // Buffer.from silently ignores garbage; verify round-trip length.
      if (buf.length !== Math.floor((b64.replace(/=+$/, "").length * 3) / 4)) return null;
      return new Uint8Array(buf);
    }
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

/** Standard base64 encode of raw bytes. */
export function base64Encode(bytes: Uint8Array): string {
  if (hasBuffer) return Buffer.from(bytes).toString("base64");
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
