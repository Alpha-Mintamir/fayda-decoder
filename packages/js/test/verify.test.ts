import { describe, expect, it } from "vitest";
import { decodePayload } from "../src/parser.js";
import { verifySignature } from "../src/verify.js";

const encoder = new TextEncoder();

function base64Url(input: Uint8Array): string {
  return Buffer.from(input).toString("base64url");
}

function pem(spki: ArrayBuffer): string {
  const body = Buffer.from(spki).toString("base64").match(/.{1,64}/g)?.join("\n");
  return `-----BEGIN PUBLIC KEY-----\n${body}\n-----END PUBLIC KEY-----`;
}

async function signedPayload(): Promise<{ payload: string; publicKeyPem: string }> {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );
  const header = base64Url(encoder.encode(JSON.stringify({ alg: "RS256" })));
  const external =
    "UklGRgAAAAA:DLT:Synthetic Person:V:4:G:F:A:6140123412341234:D:2000/01/02";
  const signingInput = `${header}.${base64Url(encoder.encode(external))}`;
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    keyPair.privateKey,
    encoder.encode(signingInput),
  );
  const publicKey = await crypto.subtle.exportKey("spki", keyPair.publicKey);
  return {
    payload: `${external}:SIGN:${header}..${base64Url(new Uint8Array(signature))}`,
    publicKeyPem: pem(publicKey),
  };
}

describe("verifySignature", () => {
  it("verifies Fayda's detached RS256 serialization with a caller key", async () => {
    const fixture = await signedPayload();
    const result = decodePayload(fixture.payload);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    await expect(
      verifySignature(result, { publicKeyPem: fixture.publicKeyPem }),
    ).resolves.toMatchObject({
      verified: true,
      algorithm: "RS256",
      key_source: "caller",
      reason: null,
    });
  });

  it("rejects a changed external payload", async () => {
    const fixture = await signedPayload();
    const result = decodePayload(fixture.payload.replace("Synthetic Person", "Forged Person"));
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    await expect(
      verifySignature(result, { publicKeyPem: fixture.publicKeyPem }),
    ).resolves.toMatchObject({
      verified: false,
      reason: "INVALID_SIGNATURE",
    });
  });
});
