# Fayda ID QR Decoder — Implementation Guide

A stack-agnostic guide for building a developer library that turns the QR code
on the back of the Ethiopian **Fayda** national ID card into clean, structured
JSON. Everything in here was learned from a working production implementation
(PHP + browser JS + Flutter) that decodes real cards, including low-quality
phone photos of printed cards.

> Reference implementation (battle-tested, in this repo):
> - Payload parser: `.tmp-laravel-app/app/Services/FaydaIdParser.php`
> - Image → QR pipeline: `.tmp-laravel-app/app/Services/FaydaQrDecoder.php`
> - Browser decode: jsQR usage in `.tmp-laravel-app/resources/views/admin/dashboard.blade.php`
> - Flutter decode: `mobile_scanner` (ML Kit) usage in `mobile/lib/features/admin/admin_start_rental_screen.dart`

---

## 1. The payload format (observed, version `V:4`)

The QR text is a single colon-delimited string:

```
<base64url-webp-face>:DLT:<full name>:V:<version>:G:<M|F>:A:<FAN>:D:<yyyy/mm/dd>:SIGN:<JWS>
```

Concretely, after splitting:

| Part | Meaning | Notes |
| --- | --- | --- |
| everything before `:DLT:` | Face thumbnail | base64url (`-_` alphabet, may lack padding). Decodes to a **WebP** image — validate by checking the decoded bytes start with `RIFF`. Typically a small (~96px) headshot. |
| first segment after `:DLT:` | Full name | May contain spaces; may be Latin or Ethiopic script depending on card. Take everything up to the next `:`. |
| `V` | Payload version | Observed `4`. Parse strictly; reject unknown versions with a distinct error rather than guessing. |
| `G` | Gender | `M` or `F`. |
| `A` | FAN (Fayda Account Number) | The card number. Observed as a numeric string; validate `^\d{10,20}$` (typically 16 digits). |
| `D` | Date of birth | `yyyy/mm/dd`, **Gregorian** calendar. |
| everything after `:SIGN:` | **JWS (JSON Web Signature)** | See §5 — this is what makes a *verifier* possible, not just a decoder. |

### Parsing algorithm (language-neutral)

```
1. trim payload; reject if it does not contain both ":DLT:" and ":SIGN:"
2. facePart, rest = split(payload, ":DLT:", limit 2)
3. fields, jws  = split(rest, ":SIGN:", limit 2)
4. segments     = split(fields, ":")
5. name         = segments.shift()            # reject if empty
6. map          = pairwise(segments)          # {V: "4", G: "M", A: "…", D: "…"}
7. validate each field independently; a bad field becomes null,
   it does NOT fail the whole parse (the name alone is already useful)
8. face = base64url_decode(facePart); keep only if bytes start with "RIFF"
```

Gotchas learned the hard way:

- **Never split the name eagerly** — split the key/value tail pairwise instead,
  since the name itself is a positional (not keyed) field.
- **base64url, not base64**: translate `-_` → `+/` before decoding the face,
  and use strict decoding so garbage is rejected.
- Field order after the name has been stable in observed cards, but parse by
  key, not by position.
- Keep the **raw payload** and a **raw field map** in your output. When NIDP
  ships `V:5`, consumers can still get at the data while you add support.

---

## 2. Image → QR text (the hard part)

Decoding the QR *text* from a *clean* screenshot is trivial in any stack. The
value of this library is decoding **phone photos of physical printed cards**:
glare, angle, low resolution, chat-app recompression (Telegram/WhatsApp
downscale aggressively). The pipeline that made both our real-world test
images pass:

```
attempt 1: decode the image as-is
attempt 2: decode with grayscale + increased contrast
attempt 3: upscale 2x, grayscale → decode (both option variants)
attempt 4: upscale 3x, grayscale → decode (both option variants)
give up  → error NO_QR_FOUND / QR_UNREADABLE
```

Notes:

- **Upscaling is the surprising winner.** Small photos of printed cards fail
  because the QR finder patterns are only a few pixels wide; a plain 2–3x
  bilinear upscale (no fancy interpolation needed — bicubic actually caused
  problems in some GD builds) makes them resolve.
- Cap the upscaled size (~4500px on the long edge) to bound memory.
- Grayscale + contrast helps with colored card backgrounds and shadows.
- Stop at the **first variant whose decoded text parses as a valid Fayda
  payload** (run the §1 parser as the accept test, not just "any QR found" —
  cards can have other QRs nearby, e.g. on documents behind the card).
- The Fayda QR is dense (face image inside!), so it is a high-version QR code.
  Choose a decoder library that handles version ~25+ codes; toy decoders fail.

Suggested decoder libs per stack:

| Stack | QR decode | Image ops |
| --- | --- | --- |
| JS/TS (browser + Node) | `zxing-wasm` (zxing-cpp compiled to wasm) — **jsQR failed on a real Telegram-recompressed card photo at every preprocessing level**, zxing-cpp decoded the same image as-is in ~50ms (v23, ECL, 1084 chars) | `<canvas>` in browser, `sharp` in Node |
| Python | `zxing-cpp` bindings (best) or `pyzbar` | `Pillow`/`OpenCV` |
| Go | `github.com/makiuchi-d/gozxing` | `image` stdlib |
| Rust | `rqrr` or `rxing` | `image` crate |
| PHP | `chillerlan/php-qrcode` v6 (proven here; do NOT use the abandoned `khanamiryan` lib — broken on PHP 8.5) | GD |
| Flutter | `mobile_scanner` (ML Kit `BarcodeScanner`, proven here) | on-device, handles preprocessing itself |

---

## 3. Public API design

Two entry points, same result object:

```ts
decodePayload(text: string): FaydaResult          // already have QR text
decodeImage(bytes: Uint8Array): Promise<FaydaResult>  // runs §2 pipeline first
```

Result shape (make this a published JSON Schema):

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
  "meta": { "library": "fayda-decoder", "version": "1.0.0" }
}
```

Design rules:

- **Normalize outward**: DOB always ISO `yyyy-mm-dd`, gender always `M`/`F`,
  face always base64 (not raw bytes) in the JSON form; offer bytes via a
  helper for native callers.
- **Error taxonomy as codes**, not messages (callers build UX on these):
  - `NO_QR_FOUND` — no QR detected in the image → "retake the photo"
  - `QR_UNREADABLE` — QR detected but undecodable → "closer / more light"
  - `NOT_FAYDA` — QR decoded but payload isn't a Fayda structure → "wrong side of the card / wrong document"
  - `UNSUPPORTED_VERSION` — Fayda-shaped but unknown `V` → "update the library"
- Partial success is success: name parsed but DOB malformed → `ok: true`,
  `date_of_birth: null`. Only structural failure is an error.
- Zero I/O, zero network, zero logging in the core library. Privacy is a
  feature (see §6).

---

## 4. Repository & distribution strategy

```
fayda-decoder/
  SPEC.md              # §1 + §2 of this document, maintained as the source of truth
  schema/result.schema.json
  testdata/            # shared test vectors (see below)
  packages/
    js/                # npm: works browser + Node
    php/               # composer (port of the reference impl in this repo)
    dart/              # pub.dev
    python/            # later, on demand
  playground/          # static site: drop a photo → JSON (marketing + QA)
```

- **Test vectors are the contract.** `testdata/` holds payload-string →
  expected-JSON pairs; every language port must pass the same vectors.
  *Never commit a real person's payload* — build synthetic payloads (real
  structure, fake name/FAN/DOB, tiny generated WebP) plus, privately, keep an
  encrypted set of real samples for local regression testing.
- Ship the JS package first (biggest reach), PHP second (direct port of the
  reference implementation, trivial), Dart third.
- License MIT. Name it clearly as a community project — "Fayda" is the
  National ID Program's (NIDP) brand; include a "not affiliated with or
  endorsed by NIDP" disclaimer. Consider reaching out to NIDP once it works;
  they may adopt/bless it.
- Optional revenue later: a hosted `POST /decode` endpoint (image in, JSON
  out) for no-integration users, and a verification service if §5 pans out.

---

## 5. Signature verification (the upgrade from decoder → verifier)

The tail after `:SIGN:` is a **JWS**. This is the single most valuable thing
to research, because verifying it turns "this QR *claims* X" into "NIDP
*attests* X" — anyone can print a fake QR, so unsigned parsing must never be
sold as authentication.

What was found (observed 2026-08-16):

1. It is a detached compact JWS: `header..signature` (empty payload segment).
2. The protected header is exactly `{"alg":"RS256"}` — no `kid` or `x5c`.
3. The signed input is `base64url(header) + "." + base64url(UTF-8(external))`,
   where `external` is every character before `:SIGN:`. The signature therefore
   covers the embedded face and all identity fields.
4. NIDP's official scanner at `https://id.et/scanId` bundles separate RSA public
   keys for V2, V3, and V4. Its V4 key verifies a real card.
5. The optional `fayda-decoder/verify` entry point pins that V4 key (with its
   SPKI SHA-256 fingerprint documented inline in `src/verify.ts`); decoding
   itself still leaves `signature.verified: null` so trust is always explicit.

The remaining gap is key operations: NIDP publishes no JWKS/rotation/revocation
endpoint for the card-signing key, so the key is pinned and callers can override
it via `verifySignature(result, { publicKeyPem })`. A verified signature proves
authenticity (NIDP signed these fields), not that the card is currently valid.

---

## 6. Privacy & legal (non-negotiables)

- Offline/on-device by default; the core library must never phone home.
- No PII in logs, exceptions, or error messages (don't echo the payload back
  in errors — it contains a face and a national ID number).
- Document the integrator's responsibilities under Ethiopia's Personal Data
  Protection Proclamation (No. 1321/2024): purpose limitation, retention,
  consent.
- The face thumbnail is biometric-adjacent data — return it only when the
  caller opts in (`includeFace: true`), so naive integrations don't store
  faces by accident.

---

## 7. MVP milestones

1. **SPEC.md + synthetic test vectors** (½ day) — freeze the contract.
2. **JS/TS package** (1–2 days): `decodePayload` + `decodeImage` with the §2
   pipeline (canvas in browser, `sharp` in Node), vectors passing, published
   to npm.
3. **Playground page** (½ day): static site, drag-drop a card photo, JSON +
   face preview rendered locally (no upload — reinforces the privacy story).
4. **PHP package** (½ day): port of the reference implementation here.
5. **Signature research** (open-ended): §5 checklist; if it works, release
   the `verify` module and re-position the project as a verifier.
6. Dart package, hosted API, and NIDP outreach as demand appears.
