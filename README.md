# Fayda Decoder

Open-source, offline tooling that decodes (and verifies) the QR code on the
Ethiopian **Fayda** national ID card, turning it into clean, structured JSON.

> Community project. **Not affiliated with or endorsed by** Ethiopia's National
> ID Program (NIDP). "Fayda" is NIDP's brand.

The published package lives in [`packages/js`](packages/js) — see its
[README](packages/js/README.md) for install and usage. This repo is a monorepo
so future language ports can share one spec and one set of test vectors.

## Why

Getting access to the official Fayda API is a slow onboarding process most
developers can't complete. But the card itself already carries the data — name,
gender, FAN (card number), date of birth, a face thumbnail, and a digital
signature — inside the QR code. This library reads and verifies it entirely
on-device, with no network calls and no API key.

## Layout

```
SPEC.md                   # payload format + parsing contract (source of truth)
schema/result.schema.json # JSON Schema for the decoder result
testdata/vectors.json     # synthetic test vectors every language port must pass
packages/js/              # npm: fayda-decoder (TypeScript, browser + Node)
fayda-decoder-implementation-guide.md  # implementation notes for porters
```

## Development

```bash
npm install
npm test          # run the JS package test suite
npm run build     # build the JS package (ESM + CJS + d.ts)
npm run vectors   # regenerate testdata/vectors.json (synthetic data only)
```

## Roadmap

1. ~~TypeScript package: `decodePayload` + `decodeImage` with the photo
   preprocessing pipeline~~ (done)
2. ~~Detached JWS signature verification against NIDP's V4 key~~ (done)
3. Playground page: drop a card photo, get JSON — all local, no upload
4. PHP (Composer) and Dart (pub.dev) ports, passing the same vectors

## Privacy rules for contributors

Never commit a real person's card payload, image, or QR — it contains a face
image and a national ID number. The test vectors in `testdata/vectors.json` are
fully synthetic. Keep any real samples for local regression testing in
`testdata/private/` (gitignored) and never share them.

## License

MIT — see [LICENSE](LICENSE).
