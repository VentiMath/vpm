'use strict';
const { Buffer, isUtf8 } = require('node:buffer');
const { isAnyArrayBuffer } = require('node:util').types;
const jwa = require('vjwa');

const names = Object.freeze(['HS', 'RS', 'PS', 'ES'].flatMap(prefix =>
  [256, 384, 512].map(size => prefix + size)));
const profiles = new Map([...names, 'none'].map(name => [name, jwa(name)]));
function requireProfile(name) {
  if (!name) throw Object.assign(new Error('Missing algorithm parameter for jws.verify'), {code: 'MISSING_ALGORITHM'});
  const profile = profiles.get(name);
  if (!profile) throw new TypeError(typeof name === 'string'
    ? JSON.stringify(name) + ' is not a valid algorithm.' : 'Expected a JWS algorithm name');
  return profile;
}

function binary(input) {
  if (Buffer.isBuffer(input)) return input;
  if (ArrayBuffer.isView(input)) return Buffer.from(input.buffer, input.byteOffset, input.byteLength);
  if (isAnyArrayBuffer(input)) return Buffer.from(input);
}

function headerFields(json) {
  const h = JSON.parse(json);
  if (!h || typeof h !== 'object' || Array.isArray(h) ||
      !Object.hasOwn(h, 'alg') || typeof h.alg !== 'string' || h.alg.length === 0) return null;
  const encoded = Object.hasOwn(h, 'b64');
  if (encoded && h.b64 !== true) return null;
  if (Object.hasOwn(h, 'crit')) {
    if (!encoded || !Array.isArray(h.crit) || h.crit.length !== 1 || h.crit[0] !== 'b64') return null;
  }
  return h;
}

// Keep serialized metadata only. Copy short encoded keys upon admission so
// that a substring of an incoming token cannot retain its entire body.
const outgoing = new Map();
const incoming = new Map();
function retain(store, id, item) {
  if (id.length <= 4096) {
    if (store.size >= 16) store.delete(store.keys().next().value);
    store.set(store === incoming ? Buffer.from(id, 'ascii').toString('ascii') : id, item);
  }
  return item;
}

function prepare(header) {
  if (!header || typeof header !== 'object' || Array.isArray(header)) throw new TypeError('Expected a header object');
  const json = JSON.stringify(header);
  if (!json) throw new TypeError('Expected a serializable header');
  const hit = outgoing.get(json);
  if (hit) return hit;
  const h = headerFields(json);
  if (!h) throw new TypeError('Invalid or unsupported JWS header');
  return retain(outgoing, json, Object.freeze({
    alg: h.alg, prefix: Buffer.from(json).toString('base64url') + '.', sign: requireProfile(h.alg).sign,
  }));
}

function pick(options, name) {
  return options.secret ?? options[name] ?? options.key;
}
function seal(plan, value, key, encoding) {
  let bytes = binary(value);
  if (!bytes) {
    const raw = typeof value === 'string' || typeof value === 'number';
    const text = raw ? String(value) : JSON.stringify(value);
    if (text === undefined) throw new TypeError('Expected a serializable payload');
    bytes = Buffer.from(text, encoding || 'utf8');
  }
  const data = plan.prefix + bytes.toString('base64url');
  return data + '.' + plan.sign(data, key);
}
function sign(options) {
  return seal(prepare(options.header), options.payload, pick(options, 'privateKey'), options.encoding);
}

// For a final one- or two-byte group the unused low bits must be zero.
// All other checks are alphabet and delimiter checks, with no scratch buffer.
function validEnd(text, start, end) {
  switch ((end - start) & 3) {
    case 0: return true;
    case 2: return 'AQgw'.includes(text[end - 1]);
    case 3: return 'AEIMQUYcgkosw048'.includes(text[end - 1]);
    default: return false;
  }
}
const invalidChar = /[^A-Za-z0-9_.-]/;
function validAlphabet(text, left, right) {
  if (right - left <= 4096) return !invalidChar.test(text);
  if (invalidChar.test(text.slice(0, left)) || invalidChar.test(text.slice(right + 1))) return false;
  // Bounded, quartet-aligned blocks. A skipped byte always shortens a
  // length-checked Node decode. Exclude the non-URL aliases and UTF-16
  // truncation first. Bun's decoder needs an exact canonical round trip.
  const reencode = !!process.versions.bun;
  for (let i = left + 1; i < right; i += 65536) {
    const segment = text.slice(i, Math.min(i + 65536, right));
    if (!reencode && (segment.includes('+') || segment.includes('/') ||
        segment.includes('=') || /[\u0100-\uffff]/.test(segment))) return false;
    const buffer = Buffer.from(segment, 'base64url');
    if (buffer.length !== Math.floor(segment.length * 3 / 4)) return false;
    if (reencode && buffer.toString('base64url') !== segment) return false;
  }
  return true;
}
function read(input) {
  const text = typeof input === 'string' ? input : binary(input)?.toString();
  if (!text) return null;
  const left = text.indexOf('.');
  const right = text.lastIndexOf('.');
  if (left <= 0 || right === left || text.indexOf('.', left + 1) !== right ||
      !validEnd(text, 0, left) || !validEnd(text, left + 1, right) ||
      !validEnd(text, right + 1, text.length) || !validAlphabet(text, left, right)) return null;
  const id = text.slice(0, left);
  let meta = incoming.get(id);
  if (!meta) {
    const raw = Buffer.from(id, 'base64url');
    if (!isUtf8(raw)) return null;
    const json = raw.toString();
    let h;
    try { h = headerFields(json); } catch { return null; }
    if (!h) return null;
    meta = retain(incoming, id, Object.freeze({json, alg: h.alg}));
  }
  return {text, left, right, meta};
}
function check(record, algorithm, key) {
  const profile = requireProfile(algorithm);
  if (!record || algorithm !== record.meta.alg) return false;
  const {text, right} = record;
  return profile.verify(text.slice(0, right), text.slice(right + 1), key);
}
function unpack(record, options) {
  if (!record) return null;
  const {text, left, right, meta} = record;
  const header = JSON.parse(meta.json);
  const bytes = Buffer.from(text.slice(left + 1, right), 'base64url');
  const json = (Object.hasOwn(header, 'typ') && header.typ === 'JWT') || options?.json;
  if (json && !isUtf8(bytes)) throw new SyntaxError('JSON payload must be valid UTF-8');
  return {header, payload: json ? JSON.parse(bytes.toString()) : bytes.toString(options?.encoding || 'utf8'),
    signature: text.slice(right + 1)};
}
function verify(input, algorithm, key) { return check(read(input), algorithm, key); }
function decode(input, options) { return unpack(read(input), options); }
module.exports = {names, sign, verify, decode, binary, pick, prepare, seal, read, check, unpack};
