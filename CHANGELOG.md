# Changelog

All notable changes to the `fayda-decoder` npm package.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the package adheres to [Semantic Versioning](https://semver.org/).

## Unreleased

### Fixed

- Split the JWS on the last `:SIGN:` marker so an earlier occurrence in the
  name field does not swallow the real signature (`@ben-on-tech`).
- Pin years below 100 after `Date.UTC` so they are not remapped to 1900-1999
  (`@ben-on-tech`).
- Accept optional `=` padding in base64url face data, without treating `\` as
  a valid alphabet character.

## 0.1.0 — unreleased

Initial release.

### Added

- `decodePayload(text)` — parse Fayda QR text into structured JSON
  (name, gender, FAN, date of birth, WebP face thumbnail, JWS).
- `decodeImage(bytes)` — decode from encoded image bytes (JPEG/PNG/WebP/…),
  with a preprocessing pipeline (grayscale, contrast, upscaling) tuned for
  low-quality phone photos of printed cards. Uses native codecs in the browser
  and the optional `sharp` peer dependency in Node.
- `decodeImageData({ data, width, height })` — decode from raw RGBA pixels
  (camera frames, canvas).
- QR detection via `zxing-wasm` (zxing-cpp), which reliably reads the dense
  Fayda QR where pure-JS decoders fail. `prepareQrEngine()` exposed for
  self-hosting the `.wasm` binary in browsers.
- `fayda-decoder/verify` entry point: detached RS256 JWS verification against
  the pinned NIDP V4 public key (recovered from the official offline scanner),
  with `publicKeyPem` override support.
- Structured error codes (`NO_QR_FOUND`, `QR_UNREADABLE`, `NOT_FAYDA`,
  `UNSUPPORTED_VERSION`), partial-success field parsing, and opt-in face
  extraction (`includeFace`).
- ESM + CJS builds with TypeScript declarations; zero-network, zero-logging
  core.
