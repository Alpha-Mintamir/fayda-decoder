import type { FaydaSuccess } from "./types.js";

/**
 * FaydaEncode V4 RS256 public key.
 *
 * Provenance: recovered from the official NIDP offline scanner at
 * https://id.et/scanId (Next.js bundle observed 2026-08-16), which selects this
 * key when the payload version is 4. It verifies real V4 cards.
 *
 * SPKI SHA-256 fingerprint:
 *   803dcd26057edc1423a5b9655f03c945b84a146be28caa754bc460a3fea6624a
 *
 * NIDP does not publish a JWKS/rotation endpoint for the card-signing key, so
 * this is pinned. If NIDP rotates it, verification of newer cards will fail
 * until this constant is updated; check the fingerprint above against the
 * scanner bundle when that happens.
 */
export const FAYDA_V4_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxMWfApFZBq/qIotUjrkY
bdyXQcHOUgZsqZy3QUcXr50t+DfwYKkSfMnTZFHekptAWA4HM5upav6xqFuP+3Pi
KmajY2Imkl60bF4Bt9qcch74jPSObH/1CE0xs75dqLb+CfoTG1+i4n3Fz5cN9Mxp
EGE7pmvIdYtaAUCoKA/cjQ5QY426ttp4EQcnh5vmyr1e7ur9LjqVVsurfefxlsR+
sRfB2RFuaEGrLO/75UeUSY2x1nTHzOvycWYaCve1YfunHkXA8JvUy73+b33ixIgw
QuqUkOuyKhytFr5l6N1gfjTvOOysclCH5o8jy7KyzgyK17kHXPAaKuxYXH9pGtAF
0wIDAQAB
-----END PUBLIC KEY-----`;

export type VerificationFailureReason =
  | "SIGNATURE_MISSING"
  | "MALFORMED_JWS"
  | "UNSUPPORTED_ALGORITHM"
  | "UNSUPPORTED_VERSION"
  | "INVALID_SIGNATURE";

export interface SignatureVerification {
  verified: boolean;
  algorithm: "RS256" | null;
  payload_version: string;
  key_source: "bundled_nidp_v4" | "caller";
  reason: VerificationFailureReason | null;
}

export interface VerifyOptions {
  /**
   * Override the bundled key. Useful for controlled key rotation and tests.
   * The caller is responsible for establishing trust in an override key.
   */
  publicKeyPem?: string;
}

/**
 * Verify the detached JWS carried by a parsed Fayda QR.
 *
 * Fayda V4 uses compact JWS serialization with an empty payload segment:
 * `header..signature`. The external payload is exactly every character before
 * `:SIGN:` in the QR text. RS256 signs:
 *
 * `base64url(header) + "." + base64url(UTF-8(external payload))`
 */
export async function verifySignature(
  result: FaydaSuccess,
  options: VerifyOptions = {},
): Promise<SignatureVerification> {
  const keySource = options.publicKeyPem ? "caller" : "bundled_nidp_v4";
  const failure = (
    reason: VerificationFailureReason,
    algorithm: "RS256" | null = null,
  ): SignatureVerification => ({
    verified: false,
    algorithm,
    payload_version: result.payload_version,
    key_source: keySource,
    reason,
  });

  const jws = result.signature.jws;
  if (!jws) return failure("SIGNATURE_MISSING");
  if (result.payload_version !== "4" && !options.publicKeyPem) {
    return failure("UNSUPPORTED_VERSION");
  }

  const parts = jws.split(".");
  if (parts.length !== 3 || parts[0] === "" || parts[1] !== "" || parts[2] === "") {
    return failure("MALFORMED_JWS");
  }

  let header: unknown;
  try {
    header = JSON.parse(new TextDecoder().decode(base64UrlDecode(parts[0])));
  } catch {
    return failure("MALFORMED_JWS");
  }
  if (
    typeof header !== "object" ||
    header === null ||
    !("alg" in header) ||
    (header as { alg?: unknown }).alg !== "RS256"
  ) {
    return failure("UNSUPPORTED_ALGORITHM");
  }

  const markerIndex = result.raw.payload.lastIndexOf(":SIGN:");
  if (markerIndex === -1) return failure("MALFORMED_JWS", "RS256");
  const detachedPayload = result.raw.payload.slice(0, markerIndex);
  const signingInput = `${parts[0]}.${base64UrlEncode(
    new TextEncoder().encode(detachedPayload),
  )}`;

  try {
    const publicKey = await importPublicKey(
      options.publicKeyPem ?? FAYDA_V4_PUBLIC_KEY_PEM,
    );
    const verified = await globalThis.crypto.subtle.verify(
      { name: "RSASSA-PKCS1-v1_5" },
      publicKey,
      toArrayBuffer(base64UrlDecode(parts[2])),
      new TextEncoder().encode(signingInput),
    );
    return {
      verified,
      algorithm: "RS256",
      payload_version: result.payload_version,
      key_source: keySource,
      reason: verified ? null : "INVALID_SIGNATURE",
    };
  } catch {
    return failure("INVALID_SIGNATURE", "RS256");
  }
}

async function importPublicKey(pem: string): Promise<CryptoKey> {
  const body = pem
    .replace(/-----BEGIN PUBLIC KEY-----/g, "")
    .replace(/-----END PUBLIC KEY-----/g, "")
    .replace(/\s+/g, "");
  return globalThis.crypto.subtle.importKey(
    "spki",
    toArrayBuffer(base64Decode(body)),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
}

function base64UrlDecode(input: string): Uint8Array {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  return base64Decode(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
}

function base64Decode(input: string): Uint8Array {
  const binary = atob(input);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function base64UrlEncode(input: Uint8Array): string {
  let binary = "";
  for (const byte of input) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function toArrayBuffer(input: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(input.byteLength);
  copy.set(input);
  return copy.buffer;
}
