// Generates synthetic test vectors into testdata/vectors.json.
// All payloads are fake: fabricated names, FANs, DOBs, and a generated WebP.
// Never commit a real person's payload - it contains a face and a national ID number.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

const faceWebp = await sharp({
  create: { width: 8, height: 8, channels: 3, background: { r: 180, g: 140, b: 110 } },
})
  .webp()
  .toBuffer();

const faceB64Url = faceWebp.toString("base64url");
const faceB64Std = faceWebp.toString("base64");

// Structurally JWS-shaped but cryptographically meaningless.
const fakeJws =
  "eyJhbGciOiJSUzI1NiIsImtpZCI6ImZha2UifQ.eyJzeW50aGV0aWMiOnRydWV9.ZmFrZS1zaWduYXR1cmU";

const payload = (face, name, tail) => `${face}:DLT:${name}:${tail}:SIGN:${fakeJws}`;

const vectors = [
  {
    name: "valid v4, latin name",
    payload: payload(faceB64Url, "Abebe Kebede Alemu", "V:4:G:M:A:6140123412341234:D:2002/11/26"),
    options: { includeFace: true },
    expected: {
      ok: true,
      payload_version: "4",
      fields: {
        full_name: "Abebe Kebede Alemu",
        gender: "M",
        fan: "6140123412341234",
        date_of_birth: "2002-11-26",
        face: { format: "webp", base64: faceB64Std },
      },
      signature: { present: true, verified: null },
    },
  },
  {
    name: "valid v4, ethiopic name, face excluded by default",
    payload: payload(faceB64Url, "አልማዝ ተስፋዬ በቀለ", "V:4:G:F:A:6140987654321098:D:1994/05/07"),
    options: {},
    expected: {
      ok: true,
      payload_version: "4",
      fields: {
        full_name: "አልማዝ ተስፋዬ በቀለ",
        gender: "F",
        fan: "6140987654321098",
        date_of_birth: "1994-05-07",
        face: null,
      },
      signature: { present: true, verified: null },
    },
  },
  {
    name: "bad DOB becomes null, parse still succeeds",
    payload: payload(faceB64Url, "Chaltu Gemechu Tolessa", "V:4:G:F:A:6140111122223333:D:1990/02/31"),
    options: {},
    expected: {
      ok: true,
      fields: { full_name: "Chaltu Gemechu Tolessa", date_of_birth: null, fan: "6140111122223333" },
    },
  },
  {
    name: "bad FAN becomes null, parse still succeeds",
    payload: payload(faceB64Url, "Dawit Haile Mariam", "V:4:G:M:A:12AB34:D:1988/12/01"),
    options: {},
    expected: {
      ok: true,
      fields: { full_name: "Dawit Haile Mariam", fan: null, date_of_birth: "1988-12-01" },
    },
  },
  {
    name: "non-webp face is dropped even when requested",
    payload: payload("aGVsbG8td29ybGQ", "Hana Girma Wolde", "V:4:G:F:A:6140222233334444:D:2000/01/15"),
    options: { includeFace: true },
    expected: { ok: true, fields: { full_name: "Hana Girma Wolde", face: null } },
  },
  {
    name: "unknown version is rejected but raw map is preserved",
    payload: payload(faceB64Url, "Samuel Bekele Ayele", "V:5:G:M:A:6140333344445555:D:1999/07/21"),
    options: {},
    expected: {
      ok: false,
      error: { code: "UNSUPPORTED_VERSION" },
      raw: { map: { V: "5", G: "M", A: "6140333344445555", D: "1999/07/21" } },
    },
  },
  {
    name: "missing :DLT: marker is not fayda",
    payload: `${faceB64Url}:Abebe:V:4:SIGN:${fakeJws}`,
    options: {},
    expected: { ok: false, error: { code: "NOT_FAYDA" } },
  },
  {
    name: "missing :SIGN: marker is not fayda",
    payload: `${faceB64Url}:DLT:Abebe Kebede:V:4:G:M`,
    options: {},
    expected: { ok: false, error: { code: "NOT_FAYDA" } },
  },
  {
    name: "empty name is not fayda",
    payload: payload(faceB64Url, "", "V:4:G:M:A:6140123412341234:D:2002/11/26"),
    options: {},
    expected: { ok: false, error: { code: "NOT_FAYDA" } },
  },
  {
    name: "random text is not fayda",
    payload: "https://example.com/some-other-qr",
    options: {},
    expected: { ok: false, error: { code: "NOT_FAYDA" } },
  },
];

const out = {
  $comment:
    "Synthetic Fayda payload test vectors. Every language port must pass these. All data is fake.",
  vectors,
};

await mkdir(join(root, "testdata"), { recursive: true });
await writeFile(join(root, "testdata", "vectors.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`wrote ${vectors.length} vectors to testdata/vectors.json`);
