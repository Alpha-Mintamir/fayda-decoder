// Regression test against real card photos. These live in testdata/private/
// which is gitignored (they contain a real face and national ID number), so
// this suite runs only on machines that have samples locally.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { decodeImage } from "../src/index.js";
import { verifySignature } from "../src/verify.js";

const here = dirname(fileURLToPath(import.meta.url));
const privateDir = join(here, "..", "..", "..", "testdata", "private");

const samples = existsSync(privateDir)
  ? readdirSync(privateDir).filter((f) => /^real-card.*\.(png|jpe?g|webp)$/i.test(f))
  : [];

describe.skipIf(samples.length === 0)("real card photos (private, gitignored)", () => {
  for (const file of samples) {
    it(`decodes ${file}`, async () => {
      const bytes = new Uint8Array(readFileSync(join(privateDir, file)));
      const result = await decodeImage(bytes, { includeFace: true });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.fields.full_name.length).toBeGreaterThan(0);
        expect(result.payload_version).toBe("4");
        expect(result.signature.present).toBe(true);
        expect(result.fields.face?.format).toBe("webp");
        await expect(verifySignature(result)).resolves.toMatchObject({
          verified: true,
          algorithm: "RS256",
          key_source: "bundled_nidp_v4",
          reason: null,
        });
      }
    });
  }
});
