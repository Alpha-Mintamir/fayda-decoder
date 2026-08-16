import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { decodePayload } from "../src/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const vectorsPath = join(here, "..", "..", "..", "testdata", "vectors.json");
const { vectors } = JSON.parse(readFileSync(vectorsPath, "utf8")) as {
  vectors: Array<{ name: string; payload: string; options: object; expected: unknown }>;
};

/** Assert that `actual` contains every (nested) key/value present in `expected`. */
function expectSubset(actual: unknown, expected: unknown, path = "$"): void {
  if (expected !== null && typeof expected === "object" && !Array.isArray(expected)) {
    expect(actual, path).toBeTypeOf("object");
    for (const [key, value] of Object.entries(expected as Record<string, unknown>)) {
      expectSubset((actual as Record<string, unknown>)[key], value, `${path}.${key}`);
    }
  } else {
    expect(actual, path).toEqual(expected);
  }
}

describe("decodePayload against shared test vectors", () => {
  for (const vector of vectors) {
    it(vector.name, () => {
      const result = decodePayload(vector.payload, vector.options);
      expectSubset(result, vector.expected);
    });
  }
});

describe("decodePayload details", () => {
  const valid = vectors.find((v) => v.name.startsWith("valid v4, latin"))!;

  it("keeps the raw payload and raw field map", () => {
    const result = decodePayload(valid.payload);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.raw.payload).toBe(valid.payload.trim());
      expect(result.raw.map).toMatchObject({ V: "4", G: "M" });
    }
  });

  it("never returns the face unless includeFace is set", () => {
    const result = decodePayload(valid.payload);
    expect(result.ok && result.fields.face).toBeNull();
  });

  it("does not echo the payload in error messages (no PII in errors)", () => {
    const bad = decodePayload("6140123412341234 some random text");
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error.message).not.toContain("6140123412341234");
  });
});
