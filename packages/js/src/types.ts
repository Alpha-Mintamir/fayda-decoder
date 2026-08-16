export type FaydaErrorCode =
  /** No QR code was detected in the image. UX hint: retake the photo. */
  | "NO_QR_FOUND"
  /** A QR was detected but could not be decoded. UX hint: get closer / more light. */
  | "QR_UNREADABLE"
  /** A QR was decoded but the payload is not a Fayda structure. UX hint: wrong side of the card / wrong document. */
  | "NOT_FAYDA"
  /** Fayda-shaped payload but an unknown version. UX hint: update the library. */
  | "UNSUPPORTED_VERSION";

export interface FaydaFields {
  full_name: string;
  gender: "M" | "F" | null;
  /** Fayda Account Number (the card number). */
  fan: string | null;
  /** ISO yyyy-mm-dd, Gregorian. */
  date_of_birth: string | null;
  /** Present only when `includeFace: true` was passed and the face decoded to a valid WebP. */
  face: { format: "webp"; base64: string } | null;
}

export interface FaydaSuccess {
  ok: true;
  document: "fayda";
  payload_version: string;
  fields: FaydaFields;
  signature: { present: boolean; verified: null; jws: string | null };
  raw: { payload: string; map: Record<string, string> };
  meta: { library: string; version: string };
}

export interface FaydaFailure {
  ok: false;
  error: { code: FaydaErrorCode; message: string };
  /** Best-effort raw data, when the payload was at least structurally Fayda-shaped. */
  raw?: { payload: string; map: Record<string, string> };
}

export type FaydaResult = FaydaSuccess | FaydaFailure;

export interface DecodeOptions {
  /**
   * The face thumbnail is biometric-adjacent data. It is only returned when
   * explicitly requested, so integrations don't store faces by accident.
   */
  includeFace?: boolean;
}

/** Environment-agnostic raw RGBA image, same layout as the DOM's ImageData. */
export interface RgbaImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}
