"use strict";
const encoder = new TextEncoder(),
  decoder = new TextDecoder("utf-8", { ignoreBOM: true });
function utf8(text) {
  if (text.isWellFormed && !text.isWellFormed())
    throw new TypeError("Unpaired surrogate");
  return encoder.encode(text);
}
const stringLength = (text) => utf8(text).length;
const stringToByteArray = (text) => Array.from(utf8(text));
class DecodeBase64StringError extends Error {
  constructor() {
    super("Invalid base64 input");
    this.name = "DecodeBase64StringError";
  }
}
const alphabet =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
function binary(bytes) {
  let text = "";
  for (let start = 0; start < bytes.length; start += 8192)
    text += String.fromCharCode(...bytes.slice(start, start + 8192));
  return text;
}
const BufferAPI = globalThis.Buffer;
function encodeByteArray(bytes, webSafe = false) {
  const input = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes);
  if (typeof input.toBase64 === "function")
    return webSafe
      ? input.toBase64({ alphabet: "base64url" }).replaceAll("=", ".")
      : input.toBase64();
  const raw = BufferAPI
    ? BufferAPI.from(input.buffer, input.byteOffset, input.byteLength).toString(
        "base64",
      )
    : btoa(binary(input));
  return webSafe
    ? raw.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", ".")
    : raw;
}
function from64(value) {
  const remainder = value.length % 4;
  if (
    remainder === 1 ||
    (remainder !== 0 && /[.=]$/.test(value)) ||
    !/^[A-Za-z0-9_+\/-]*[=.]{0,2}$/.test(value)
  )
    throw new DecodeBase64StringError();
  try {
    const normalized = value.replaceAll(".", "=");
    if (BufferAPI) return BufferAPI.from(normalized, "base64");
    const standard = normalized.replaceAll("-", "+").replaceAll("_", "/");
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(standard);
    const text = atob(standard),
      out = new Uint8Array(text.length);
    for (let i = 0; i < out.length; i++) out[i] = text.charCodeAt(i);
    return out;
  } catch {
    throw new DecodeBase64StringError();
  }
}
const base64 = {
  ENCODED_VALS_BASE: alphabet,
  ENCODED_VALS: alphabet + "+/=",
  ENCODED_VALS_WEBSAFE: alphabet + "-_.",
  HAS_NATIVE_SUPPORT: true,
  encodeByteArray,
  encodeString: (text, webSafe = false) =>
    webSafe ? encodeByteArray(utf8(text), true) : btoa(text),
  decodeString: (text, webSafe = false) => {
    const bytes = from64(text);
    return webSafe ? decoder.decode(bytes) : binary(bytes);
  },
  decodeStringToByteArray: (text) => Array.from(from64(text)),
};
const base64Encode = (text) => base64.encodeString(text, true);
const base64urlEncodeWithoutPadding = (text) =>
  BufferAPI && (!text.isWellFormed || text.isWellFormed())
    ? BufferAPI.from(text).toString("base64url")
    : base64Encode(text).replace(/\.+$/, "");
function base64Decode(text) {
  try {
    return base64.decodeString(text, true);
  } catch {
    return null;
  }
}

// Emulator fixtures only. This format has no signature.
function createMockUserToken(input, project = "demo-project") {
  const id = input.sub || input.user_id;
  if (!id || "uid" in input)
    throw new Error("Emulator tokens require sub or user_id, not uid");
  const at = input.iat ?? 0;
  const claims = {
    iss: "https://securetoken.google.com/" + project,
    aud: project,
    iat: at,
    exp: at + 3600,
    auth_time: at,
    sub: id,
    user_id: id,
    firebase: { sign_in_provider: "custom", identities: {} },
    ...input,
  };
  const part = (value) => base64urlEncodeWithoutPadding(JSON.stringify(value));
  return part({ alg: "none", type: "JWT" }) + "." + part(claims) + ".";
}
// Decode metadata for the client. No authorization decision is made here.
function decode(token) {
  try {
    const fields = token.split(".");
    if (fields.length !== 3) throw Error();
    const header = JSON.parse(base64Decode(fields[0])),
      claims = JSON.parse(base64Decode(fields[1]));
    if (
      !claims ||
      !header ||
      typeof claims !== "object" ||
      typeof header !== "object"
    )
      throw Error();
    const data = claims.d ?? {};
    delete claims.d;
    return { header, claims, data, signature: fields[2] };
  } catch {
    return { header: {}, claims: {}, data: {}, signature: "" };
  }
}
const issuedAtTime = (token) => decode(token).claims.iat ?? null;
const isValidFormat = (token) => Object.hasOwn(decode(token).claims, "iat");
function isValidTimestamp(token) {
  const claims = decode(token).claims,
    now = Math.floor(Date.now() / 1000);
  const start = claims.nbf ?? claims.iat,
    end = claims.exp ?? claims.iat + 86400;
  return typeof start === "number" && start <= now && now <= end;
}
async function generateSHA256Hash(text) {
  const bytes = await globalThis.crypto.subtle.digest("SHA-256", utf8(text));
  return Array.from(new Uint8Array(bytes), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}

module.exports = {
  base64,
  DecodeBase64StringError,
  base64Encode,
  base64Decode,
  base64urlEncodeWithoutPadding,
  stringToByteArray,
  stringLength,
  createMockUserToken,
  decode,
  issuedAtTime,
  isValidFormat,
  isValidTimestamp,
  generateSHA256Hash,
};
