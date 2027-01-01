'use strict';

// This layer maps JOSE profiles to native operations. Wire encodings are
// checked here, while key parsing and all cryptography stay in node:crypto.
const native = require('node:crypto');
const { types } = require('node:util');
const { Buffer } = require('node:buffer');
const C = native.constants;

function octets(x) {
  if (typeof x === 'string' || Buffer.isBuffer(x)) return x;
  if (ArrayBuffer.isView(x)) return Buffer.from(x.buffer, x.byteOffset, x.byteLength);
  if (types.isAnyArrayBuffer(x)) return Buffer.from(x);
}

function message(data) {
  const raw = octets(data);
  if (raw !== undefined) return raw;
  const json = JSON.stringify(data);
  if (json === undefined) throw new TypeError('Expected a serializable message');
  return json;
}

// Check the native object's surface on every use, including after a cache hit.
function inspect(value) {
  if (types.isCryptoKey(value)) {
    if (!value.extractable) throw new TypeError('CryptoKey must be extractable');
    value = native.KeyObject.from(value);
  }
  if (!types.isKeyObject(value)) return;
  if (Object.hasOwn(value, 'type') || Object.hasOwn(value, 'asymmetricKeyType') ||
      Object.hasOwn(value, 'asymmetricKeyDetails')) throw new TypeError('Unexpected key metadata override');
  return value;
}

const pemCache = new Map();
function readKey(value, forSign) {
  let encoded = octets(value);
  const lookup = !forSign && typeof encoded === 'string' && encoded.length <= 16384;
  if (lookup) {
    const found = pemCache.get(encoded);
    if (found) return found;
  }
  if (encoded === undefined) {
    const direct = inspect(value);
    if (direct) return direct;
    if (!value || typeof value !== 'object' || !Object.hasOwn(value, 'key')) {
      throw new TypeError('Expected key bytes or an options object with its own key');
    }
    const material = value.key;
    const wrapped = inspect(material);
    if (wrapped) return wrapped;
    encoded = {key: octets(material) ?? material};
    for (const field of ['type', 'format', 'encoding', 'passphrase']) {
      if (Object.hasOwn(value, field)) encoded[field] = value[field];
    }
  }
  if (forSign) return native.createPrivateKey(encoded);
  const key = native.createPublicKey(encoded);
  if (lookup && /^-----BEGIN ((?:RSA )?PUBLIC KEY)-----\r?\n[A-Za-z0-9+/=\r\n]+-----END \1-----\r?\n?$/.test(encoded)) {
    if (pemCache.size >= 16) pemCache.delete(pemCache.keys().next().value);
    pemCache.set(encoded, key);
  }
  return key;
}

function decodeSignature(text, bytes) {
  if (typeof text !== 'string') throw new TypeError('Expected a base64url signature');
  if (text.length !== Math.ceil(bytes * 4 / 3)) return;
  const raw = Buffer.from(text, 'base64url');
  if (raw.length === bytes && raw.toString('base64url') === text) return raw;
}

function mac(digest, size) {
  function start(key) {
    const value = octets(key) ?? inspect(key);
    if (value === undefined || (typeof value !== 'string' && !Buffer.isBuffer(value) && value.type !== 'secret')) {
      throw new TypeError('Expected secret key material');
    }
    return native.createHmac(digest, value);
  }
  return {
    sign(data, key) {
      return start(key).update(message(data)).digest('base64url');
    },
    verify(data, text, key) {
      const tag = start(key).update(message(data));
      const bytes = decodeSignature(text, size);
      return bytes !== undefined && native.timingSafeEqual(tag.digest(), bytes);
    },
  };
}

// The width and native parameters are shared by all digests for an RSA
// key, and checked against the requested profile for each operation.
const attributes = new WeakMap();
function describe(key) {
  let info = attributes.get(key);
  if (info) return info;
  const type = key.asymmetricKeyType;
  const details = key.asymmetricKeyDetails;
  info = {type, curve: details?.namedCurve, width: Math.ceil(details?.modulusLength / 8)};
  attributes.set(key, info);
  return info;
}

function signature(hash, mode, curve, width) {
  const options = new WeakMap();
  function bind(key) {
    const cached = options.get(key);
    if (cached) return cached;
    const info = describe(key);
    const params = {key};
    if (curve) {
      if (info.type !== 'ec' || info.curve !== curve) return;
      params.dsaEncoding = 'ieee-p1363';
    } else {
      if (info.type !== 'rsa' && !(mode === 'PS' && info.type === 'rsa-pss')) return;
      params.padding = mode === 'PS' ? C.RSA_PKCS1_PSS_PADDING : C.RSA_PKCS1_PADDING;
      if (mode === 'PS') params.saltLength = C.RSA_PSS_SALTLEN_DIGEST;
    }
    const record = {params, length: width ?? info.width};
    options.set(key, record);
    return record;
  }
  return {
    sign(data, source) {
      const key = readKey(source, true);
      if (key.type !== 'private') throw new TypeError('Expected a private key');
      const plan = bind(key);
      if (!plan) throw new TypeError('Wrong key for algorithm');
      return native.sign(hash, message(data), plan.params).toString('base64url');
    },
    verify(data, text, source) {
      const key = readKey(source, false);
      if (key.type === 'secret') throw new TypeError('Expected an asymmetric key');
      const input = message(data);
      if (typeof text !== 'string') throw new TypeError('Expected a base64url signature');
      const plan = bind(key);
      if (!plan) return false;
      const bytes = decodeSignature(text, plan.length);
      return bytes !== undefined && native.verify(hash, input, plan.params, bytes);
    },
  };
}

const profiles = new Map();
for (const [bits, namedCurve, size] of [
  [256, 'prime256v1', 64], [384, 'secp384r1', 96], [512, 'secp521r1', 132],
]) {
  const hash = 'sha' + bits;
  profiles.set('ES' + bits, signature(hash, 'ES', namedCurve, size));
  profiles.set('RS' + bits, signature(hash, 'RS'));
  profiles.set('PS' + bits, signature(hash, 'PS'));
  profiles.set('HS' + bits, mac(hash, bits / 8));
}
profiles.set('none', {sign: () => '', verify: (_, text) => text === ''});

module.exports = function jwa(name) {
  const profile = profiles.get(name);
  if (!profile) throw new TypeError('Expected a valid algorithm: HS/RS/PS/ES256, 384, 512 or none');
  return {sign: profile.sign, verify: profile.verify};
};
