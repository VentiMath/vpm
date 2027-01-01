'use strict';
const jws = require('vjws');
const keys = require('./keys');
const { algorithms, bytes, plain, numericClaims, timespan } = require('./common');

const textFields = new Set(['encoding', 'keyid', 'issuer', 'jwtid', 'subject']);
const flags = new Set(['noTimestamp', 'mutatePayload', 'allowInsecureKeySizes', 'allowInvalidAsymmetricKeyTypes']);
const claims = { audience: 'aud', issuer: 'iss', subject: 'sub', jwtid: 'jti' };
const issuedFields = ['notBefore', 'expiresIn', ...Object.keys(claims)];
const restricted = ['expiresIn', 'notBefore', 'noTimestamp', ...Object.keys(claims)];

function invalid(name, expectation) {
  throw new Error('"' + name + '" ' + expectation);
}

// Copy arrays as we validate. A later getter or header hook must not be
// able to change a checked audience before it reaches the serialized JWT.
function settings(input) {
  const out = Object.create(null);
  if (input == null) return out;
  if (!plain(input)) throw new Error('Expected "options" to be a plain object.');
  for (const k of Object.keys(input)) {
    let v = input[k];
    if (textFields.has(k)) {
      if (typeof v !== 'string') invalid(k, 'must be a string');
    } else if (flags.has(k)) {
      if (typeof v !== 'boolean') invalid(k, 'must be a boolean');
      if (v && k === 'allowInvalidAsymmetricKeyTypes') throw new Error(k + ': true is not supported');
    } else if (k === 'audience') {
      if (Array.isArray(v)) v = Array.from(v);
      if (typeof v !== 'string' && !(Array.isArray(v) && v.every(x => typeof x === 'string'))) {
        invalid(k, 'must be a string or array');
      }
    } else if (k === 'header') {
      if (!plain(v)) invalid(k, 'must be an object');
    } else if (k === 'algorithm') {
      if (!algorithms.has(v)) invalid(k, 'must be a valid string enum value');
    } else if (k === 'notBefore' || k === 'expiresIn') {
      if (!Number.isInteger(v) && !(typeof v === 'string' && v.length)) {
        invalid(k, 'should be a number of seconds or string representing a timespan');
      }
    } else invalid(k, 'is not allowed in "options"');
    out[k] = v;
  }
  return out;
}

function envelope(opts, object) {
  const fields = Object.assign(Object.create(null), {
    alg: opts.algorithm ?? 'HS256', typ: object ? 'JWT' : undefined, kid: opts.keyid,
  }, opts.header);
  // Resolve any serialization hook once, before selecting the signing key.
  const header = JSON.parse(JSON.stringify(fields));
  if (!plain(header) || !Object.hasOwn(header, 'alg') || !algorithms.has(header.alg)) {
    throw new Error('invalid or unsupported JWT algorithm');
  }
  if ((opts.algorithm !== undefined || header.alg === 'none') && opts.algorithm !== header.alg) {
    throw new Error('header algorithm conflicts with options.algorithm');
  }
  return header;
}

function signingMaterial(opts, alg, input) {
  if (alg === 'none') {
    if (input != null) throw new Error('none algorithm requires a null key');
    return null;
  }
  if (!input) throw new Error('secretOrPrivateKey must have a value');
  let key;
  try { key = keys.material(input, true); }
  catch { throw new Error('secretOrPrivateKey is not valid key material'); }
  keys.validate(alg, key, true, opts.allowInsecureKeySizes);
  return key;
}

function issueClaims(source, opts) {
  if (!plain(source)) throw new Error('Expected "payload" to be a plain object.');
  const data = Object.assign(Object.create(null), source);
  if (typeof data.toJSON === 'function') throw new Error('payload must not define a toJSON method');
  numericClaims(data, key => new Error('"' + key + '" should be a number of seconds'));
  const issued = data.iat ?? Math.floor(Date.now() / 1000);
  const patch = Object.create(null);
  if (!opts.noTimestamp && !Object.hasOwn(data, 'iat')) patch.iat = issued;
  for (const option of issuedFields) {
    if (opts[option] === undefined) continue;
    const duration = option === 'notBefore' || option === 'expiresIn';
    const field = duration ? (option === 'notBefore' ? 'nbf' : 'exp') : claims[option];
    if (data[field] !== undefined) {
      const separator = duration ? ' the' : '. The';
      throw new Error('Bad "options.' + option + '" option' + separator + ' payload already has an "' + field + '" property.');
    }
    const result = duration ? timespan(opts[option], issued) : opts[option];
    if (result === undefined) invalid(option, 'should be a number of seconds or string representing a timespan eg: "1d", "20h", 60');
    patch[field] = result;
  }
  if (opts.noTimestamp) delete data.iat;
  return { data: Object.assign(data, patch), patch };
}

function encode(source, inputKey, options) {
  const opts = settings(options);
  if (source === undefined) throw new Error('payload is required');
  const binary = bytes(source);
  const object = binary === null && typeof source === 'object';
  if (!object) {
    const rejected = restricted.filter(name => opts[name] !== undefined);
    if (rejected.length) throw new Error('invalid ' + rejected.join(',') + ' option for ' + typeof source + ' payload');
  }
  const issued = object ? issueClaims(source, opts) : null;
  const header = envelope(opts, object);
  const secret = signingMaterial(opts, header.alg, inputKey);
  const token = jws.sign({
    secret, header, payload: object ? issued.data : binary ?? source,
    encoding: object ? 'utf8' : opts.encoding,
  });
  // No generated claim reaches the caller when serialization or signing fails.
  if (object && opts.mutatePayload) {
    if (opts.noTimestamp) delete source.iat;
    Object.defineProperties(source, Object.getOwnPropertyDescriptors(issued.patch));
  }
  return token;
}

module.exports = function sign(payload, key, options, callback) {
  if (typeof options === 'function') return sign(payload, key, undefined, options);
  if (callback === undefined) return encode(payload, key, options);
  if (typeof callback !== 'function') throw new TypeError('callback must be a function');
  let token;
  try { token = encode(payload, key, options); }
  catch (error) { process.nextTick(callback, error); return; }
  process.nextTick(callback, null, token);
};
