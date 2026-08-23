import { base64Encode, base64UrlDecode } from "./base64.js";
import type { DecodeOptions, FaydaFields, FaydaResult } from "./types.js";
import { LIBRARY_NAME, LIBRARY_VERSION } from "./version.js";

const SUPPORTED_VERSIONS = new Set(["4"]);

/**
 * Parse the text content of a Fayda ID QR code into structured JSON.
 *
 * Observed payload format (version 4):
 * `<base64url-webp-face>:DLT:<full name>:V:<version>:G:<M|F>:A:<FAN>:D:<yyyy/mm/dd>:SIGN:<JWS>`
 *
 * Partial success is success: a malformed individual field becomes null and
 * does not fail the whole parse. Only structural failure is an error.
 */
export function decodePayload(text: string, options: DecodeOptions = {}): FaydaResult {
  const payload = text.trim();

  if (!payload.includes(":DLT:") || !payload.includes(":SIGN:")) {
    return notFayda();
  }

  const dltIdx = payload.indexOf(":DLT:");
  const facePart = payload.slice(0, dltIdx);
  const rest = payload.slice(dltIdx + ":DLT:".length);

  const signIdx = rest.lastIndexOf(":SIGN:");
  if (signIdx === -1) return notFayda();
  const fieldsPart = rest.slice(0, signIdx);
  const jws = rest.slice(signIdx + ":SIGN:".length);

  // The name is positional (not keyed): everything up to the first ':' of the
  // key/value tail. Never split the name eagerly.
  const segments = fieldsPart.split(":");
  const fullName = (segments.shift() ?? "").trim();
  if (fullName === "") return notFayda();

  const map: Record<string, string> = {};
  for (let i = 0; i + 1 < segments.length; i += 2) {
    map[segments[i]] = segments[i + 1];
  }

  const raw = { payload, map };

  const version = map["V"] ?? null;
  if (version === null || !SUPPORTED_VERSIONS.has(version)) {
    return {
      ok: false,
      error: {
        code: "UNSUPPORTED_VERSION",
        message:
          "The payload is Fayda-shaped but uses an unsupported version. Update fayda-decoder; raw fields are available in `raw.map`.",
      },
      raw,
    };
  }

  const fields: FaydaFields = {
    full_name: fullName,
    gender: parseGender(map["G"]),
    fan: parseFan(map["A"]),
    date_of_birth: parseDob(map["D"]),
    face: options.includeFace ? parseFace(facePart) : null,
  };

  return {
    ok: true,
    document: "fayda",
    payload_version: version,
    fields,
    signature: {
      present: jws.length > 0,
      verified: null,
      jws: jws.length > 0 ? jws : null,
    },
    raw,
    meta: { library: LIBRARY_NAME, version: LIBRARY_VERSION },
  };
}

function notFayda(): FaydaResult {
  return {
    ok: false,
    error: {
      code: "NOT_FAYDA",
      message: "The QR payload is not a recognizable Fayda ID structure.",
    },
  };
}

function parseGender(value: string | undefined): "M" | "F" | null {
  return value === "M" || value === "F" ? value : null;
}

function parseFan(value: string | undefined): string | null {
  return value !== undefined && /^\d{10,20}$/.test(value) ? value : null;
}

/** `yyyy/mm/dd` (Gregorian) -> ISO `yyyy-mm-dd`, or null if not a real date. */
function parseDob(value: string | undefined): string | null {
  if (value === undefined) return null;
  const m = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(value);
  if (!m) return null;
  const [, y, mo, d] = m;
  const year = Number(y);
  const month = Number(mo);
  const day = Number(d);
  const date = new Date(Date.UTC(year, month - 1, day));
  // Date.UTC maps years 0-99 to 1900-1999. Pin the parsed year so
  // 0099/01/01 validates as year 99, not 1999.
  date.setUTCFullYear(year);
  const real =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
  return real ? `${y}-${mo}-${d}` : null;
}

/** Decode the face part; keep only if it is a WebP (RIFF container). */
function parseFace(facePart: string): FaydaFields["face"] {
  if (facePart === "") return null;
  const bytes = base64UrlDecode(facePart);
  if (bytes === null || bytes.length < 4) return null;
  const isRiff =
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
  if (!isRiff) return null;
  return { format: "webp", base64: base64Encode(bytes) };
}
