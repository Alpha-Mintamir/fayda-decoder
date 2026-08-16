# fayda-decoder

Offline decoder for the QR code on the back of the Ethiopian **Fayda** national
ID card. Turns the QR into clean, structured JSON — in the browser or Node,
with zero network calls.

> Community project. **Not affiliated with or endorsed by** Ethiopia's National
> ID Program (NIDP). "Fayda" is NIDP's brand.

## Why

Getting access to the official Fayda API requires an onboarding process most
developers can't complete. But the card itself carries the data: name, gender,
FAN (card number), date of birth, a face thumbnail, and a signature — all
inside the QR code. This library reads it entirely on-device.

## Install

```bash
npm install fayda-decoder
# Node only, if you want decodeImage() from encoded bytes:
npm install sharp
```

## Usage

Already have the QR text (from any scanner)?

```ts
import { decodePayload } from "fayda-decoder";

const result = decodePayload(qrText);
if (result.ok) {
  console.log(result.fields.full_name, result.fields.fan, result.fields.date_of_birth);
}
```

Have an image (photo of the card, screenshot, upload)?

```ts
import { decodeImage } from "fayda-decoder";

const result = await decodeImage(bytes, { includeFace: true });
```

Have raw RGBA pixels (camera frame, canvas)?

```ts
import { decodeImageData } from "fayda-decoder";

const result = decodeImageData({ data, width, height });
```

`decodeImage` runs a preprocessing pipeline tuned for phone photos of printed
cards (grayscale, contrast, 2-3x upscaling) — low-quality, recompressed photos
that plain QR scanners reject will often still decode.

### QR engine

QR detection uses [zxing-cpp](https://github.com/zxing-cpp/zxing-cpp) compiled
to WebAssembly (`zxing-wasm`). The Fayda QR is dense (version ~23, it embeds a
face image); pure-JS decoders like jsQR fail on real card photos, zxing-cpp
decodes them reliably.

- **Node**: the `.wasm` binary is loaded from the installed package — no
  network involved.
- **Browser**: by default `zxing-wasm` fetches its `.wasm` (~1 MB) from the
  jsDelivr CDN on first decode. No image data or personal data is ever sent
  anywhere — this is only the engine's own code. To self-host or inline the
  binary instead, call `prepareQrEngine({ overrides: { wasmBinary } })` before
  decoding.

### Result shape

```json
{
  "ok": true,
  "document": "fayda",
  "payload_version": "4",
  "fields": {
    "full_name": "Abebe Kebede Alemu",
    "gender": "M",
    "fan": "6140123412341234",
    "date_of_birth": "2002-11-26",
    "face": { "format": "webp", "base64": "UklGR..." }
  },
  "signature": { "present": true, "verified": null, "jws": "eyJ..." },
  "raw": { "payload": "...", "map": { "V": "4", "G": "M", "A": "...", "D": "2002/11/26" } },
  "meta": { "library": "fayda-decoder", "version": "0.1.0" }
}
```

Partial success is success: a malformed field becomes `null` without failing
the parse. On failure, `error.code` is one of:

| Code | Meaning | Suggested UX |
| --- | --- | --- |
| `NO_QR_FOUND` | No QR detected in the image | "retake the photo" |
| `QR_UNREADABLE` | QR detected but undecodable | "get closer / more light" |
| `NOT_FAYDA` | QR decoded but not a Fayda payload | "wrong side of the card" |
| `UNSUPPORTED_VERSION` | Unknown payload version (`raw.map` still returned) | "update fayda-decoder" |

## Trust model — read this

Parsing alone does not establish authenticity: anyone can print a QR with any
name on it. Fayda V4 cards carry a detached RS256 JWS covering the face and
identity fields. Verify it explicitly with the separate verifier entry point:

```ts
import { decodeImage } from "fayda-decoder";
import { verifySignature } from "fayda-decoder/verify";

const decoded = await decodeImage(bytes);
if (decoded.ok) {
  const authenticity = await verifySignature(decoded);
  if (authenticity.verified) {
    // Identity fields match a payload signed by the pinned NIDP V4 key.
  }
}
```

The decoder's `signature.verified` stays `null` because decoding makes no
implicit trust decision — verification is a separate, explicit step.

The bundled V4 public key was recovered from NIDP's official offline scanner
(`id.et/scanId`) and verifies real V4 cards. Its provenance and SPKI SHA-256
fingerprint are documented in the source (`src/verify.ts`). Two limitations to
understand before relying on it:

- **No published key distribution.** NIDP does not expose a JWKS or rotation
  endpoint for the card-signing key, so it is pinned in this package. If NIDP
  rotates the key, verification of newer cards fails until the pinned key is
  updated. You can supply your own key with `verifySignature(result, { publicKeyPem })`.
- **Verification proves authenticity, not validity.** A verified signature
  means NIDP signed these fields; it does not tell you whether the card was
  later revoked. Revocation awareness requires NIDP's online services.

## Privacy

- Fully offline: no personal data ever leaves the device; no telemetry, no
  logging. (Browser only: the QR engine's own `.wasm` file is fetched from a
  CDN by default — see "QR engine" above to self-host it.)
- Error messages never echo the payload (it contains a face and a national ID
  number).
- The face thumbnail is only returned when you pass `includeFace: true`.
- You are the data controller: handling of decoded personal data falls under
  Ethiopia's Personal Data Protection Proclamation (No. 1321/2024) — purpose
  limitation, retention, and consent are your responsibility.

## License

MIT
