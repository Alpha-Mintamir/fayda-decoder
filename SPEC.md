# Fayda QR Payload Specification

The source of truth for every language port of `fayda-decoder`. A port is
conformant when it passes every vector in `testdata/vectors.json`.

This spec was derived from real cards decoded by a production implementation.
It is observational — NIDP has not published the format — so parse defensively
and always expose raw data alongside parsed fields.

## 1. Payload format (version `V:4`)

The QR text is a single colon-delimited string:

```
<base64url-webp-face>:DLT:<full name>:V:<version>:G:<M|F>:A:<FAN>:D:<yyyy/mm/dd>:SIGN:<JWS>
```

| Part | Meaning | Notes |
| --- | --- | --- |
| everything before `:DLT:` | Face thumbnail | base64url (`-_` alphabet, padding optional). Decodes to a **WebP** image — validate by checking the decoded bytes start with `RIFF`. Typically a small (~96px) headshot. |
| first segment after `:DLT:` | Full name | May contain spaces; Latin or Ethiopic script. Positional, not keyed: take everything up to the next `:`. |
| `V` | Payload version | Observed `4`. Reject unknown versions with `UNSUPPORTED_VERSION`, never guess. |
| `G` | Gender | `M` or `F`. |
| `A` | FAN (Fayda Account Number) | The card number. Validate `^\d{10,20}$` (typically 16 digits). |
| `D` | Date of birth | `yyyy/mm/dd`, **Gregorian** calendar. |
| everything after `:SIGN:` | JWS (JSON Web Signature) | Reported as present but unverified until key research (see roadmap) lands. |

## 2. Parsing algorithm

```
1. trim payload; reject as NOT_FAYDA if it lacks ":DLT:" or ":SIGN:"
2. facePart, rest = split(payload, ":DLT:", limit 2)
3. fields, jws  = split(rest, ":SIGN:", limit 2)
4. segments     = split(fields, ":")
5. name         = segments.shift()          # NOT_FAYDA if empty
6. map          = pairwise(segments)        # {V: "4", G: "M", A: "…", D: "…"}
7. if map.V is missing or unknown -> UNSUPPORTED_VERSION (still return raw map)
8. validate each field independently; a bad field becomes null,
   it does NOT fail the whole parse
9. face = base64url_decode(facePart); keep only if bytes start with "RIFF",
   and only if the caller opted in (includeFace)
```

Rules every port must follow:

- **Never split the name eagerly** — it is positional; the key/value tail is
  parsed pairwise.
- **base64url, not base64** for the face; strict decoding, reject garbage.
- Parse the tail **by key, not by position**.
- Keep the raw payload and raw field map in the output.
- Normalize outward: DOB as ISO `yyyy-mm-dd`, gender `M`/`F`, face as base64.
- Partial success is success. Only structural failure is an error.

## 3. Error taxonomy

| Code | Meaning | Caller UX |
| --- | --- | --- |
| `NO_QR_FOUND` | No QR detected in the image | "retake the photo" |
| `QR_UNREADABLE` | QR detected but undecodable (reserved; decoders that cannot distinguish this from detection failure emit `NO_QR_FOUND`) | "closer / more light" |
| `NOT_FAYDA` | QR decoded but not a Fayda structure | "wrong side of the card / wrong document" |
| `UNSUPPORTED_VERSION` | Fayda-shaped but unknown `V` (raw map still returned) | "update the library" |

## 4. Image pipeline

For photos of physical printed cards (glare, angle, low resolution, chat-app
recompression), attempt variants in order and stop at the first decoded text
that **parses as a valid Fayda payload** (not just "any QR found"):

```
attempt 1: decode as-is
attempt 2: grayscale + contrast
attempt 3: upscale 2x + grayscale
attempt 4: upscale 3x + grayscale
give up  -> NO_QR_FOUND
```

- Plain bilinear upscaling is the surprising winner for small photos: the
  finder patterns are only a few pixels wide until upscaled.
- Cap the upscaled long edge at ~4500px to bound memory.
- The Fayda QR is dense (face image inside): observed real cards use a
  **version 23, EC level L** QR carrying ~1084 characters. Decoder choice is
  critical — jsQR failed on a real, Telegram-recompressed 1024px card photo at
  every preprocessing level, while zxing-cpp (wasm build) decoded the same
  image as-is in ~50ms. Use zxing-cpp or an equally strong decoder in every
  port.

## 5. Privacy (non-negotiable in every port)

- Offline/on-device only. The core library never performs network I/O.
- No PII in logs, exceptions, or error messages — never echo the payload back.
- The face is returned only on explicit opt-in (`includeFace: true`).
- Never commit a real person's payload to this repository. Test vectors are
  synthetic; real samples for regression testing live only in
  `testdata/private/` (gitignored).

## 6. Test vectors

`testdata/vectors.json` contains `{ name, payload, options, expected }`
entries where `expected` is a subset that must deep-match the decoder result.
Regenerate with `npm run vectors` (requires `sharp`).
