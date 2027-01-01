'use strict';
const jws = require('vjws');
const keys = require('./keys');
const { read } = require('./decode');
const { algorithms, numericClaims, own, plain, timespan } = require('./common');
const JsonWebTokenError = require('./JsonWebTokenError');
const NotBeforeError = require('./NotBeforeError');
const TokenExpiredError = require('./TokenExpiredError');

function reject(message) {
  throw new JsonWebTokenError(message);
}

const ageError = '"maxAge" should be a number of seconds or string representing a timespan eg: "1d", "20h", 60';
const flags = ['ignoreExpiration', 'ignoreNotBefore', 'complete', 'allowInvalidAsymmetricKeyTypes'];
const exact = { subject: 'sub', jwtid: 'jti', nonce: 'nonce' };
function copyList(input, field) {
  const allowed = Array.isArray(input) ? Array.from(input) : [input];
  if (field === 'algorithms') {
    if (!Array.isArray(input) || !allowed.length || allowed.some(x => !algorithms.has(x))) {
      reject('algorithms must be a non-empty array of supported algorithms');
    }
    return allowed;
  }
  const audience = field === 'audience';
  function invalidList() {
    reject(field + ' must be a string' + (audience ? ', RegExp' : '') + ' or non-empty array');
  }
  if (!allowed.length) invalidList();
  for (let i = 0; i < allowed.length; i++) {
    const entry = allowed[i];
    if (typeof entry === 'string') continue;
    if (!audience || !(entry instanceof RegExp)) invalidList();
    allowed[i] = new RegExp(entry.source, entry.flags);
  }
  return allowed;
}

// The clock, predicates and allowed algorithms belong to this request even
// if Firebase completes its asynchronous certificate lookup much later.
function policy(input) {
  if (input != null && !plain(input)) reject('options must be a plain object');
  const opts = Object.assign(Object.create(null), input);
  for (const flag of flags) {
    if (opts[flag] !== undefined && typeof opts[flag] !== 'boolean') reject(flag + ' must be a boolean');
  }
  if (opts.allowInvalidAsymmetricKeyTypes) reject('allowInvalidAsymmetricKeyTypes: true is not supported');
  if (opts.clockTimestamp === undefined) opts.clockTimestamp = Math.floor(Date.now() / 1000);
  if (opts.clockTolerance === undefined) opts.clockTolerance = 0;
  if (!Number.isFinite(opts.clockTimestamp)) reject('clockTimestamp must be a number');
  if (!Number.isFinite(opts.clockTolerance) || opts.clockTolerance < 0) reject('clockTolerance must be a finite non-negative number');
  if (opts.maxAge !== undefined && !Number.isFinite(opts.maxAge) &&
      !(typeof opts.maxAge === 'string' && opts.maxAge.length)) reject(ageError);
  for (const key of Object.keys(exact)) {
    if (opts[key] === undefined) continue;
    if (key === 'nonce' && (typeof opts.nonce !== 'string' || !opts.nonce.trim())) reject('nonce must be a non-empty string');
    if (typeof opts[key] !== 'string') reject(key + ' must be a string');
  }
  for (const key of ['algorithms', 'audience', 'issuer']) {
    if (opts[key] !== undefined) opts[key] = copyList(opts[key], key);
  }
  return opts;
}

function checkTime(body, opts) {
  const now = opts.clockTimestamp;
  const skew = opts.clockTolerance;
  const issued = own(body, 'iat');
  if (opts.maxAge !== undefined && !Number.isFinite(issued)) reject('iat required when maxAge is specified');
  numericClaims(body, name => new JsonWebTokenError('invalid ' + name + ' value'));
  const start = own(body, 'nbf');
  if (start !== undefined && !opts.ignoreNotBefore && start - now > skew) {
    throw new NotBeforeError('jwt not active', new Date(start * 1000));
  }
  function deadline(seconds, message) {
    if (seconds === undefined) reject(ageError);
    if (now - seconds >= skew) throw new TokenExpiredError(message, new Date(seconds * 1000));
  }
  const end = own(body, 'exp');
  if (!opts.ignoreExpiration && end !== undefined) deadline(end, 'jwt expired');
  if (opts.maxAge !== undefined) deadline(timespan(opts.maxAge, issued), 'maxAge exceeded');
}

function includesAudience(actual, matchers) {
  for (const entry of Array.isArray(actual) ? actual : [actual]) {
    if (typeof entry !== 'string') continue;
    for (const rule of matchers) {
      if (typeof rule === 'string') {
        if (entry === rule) return true;
      } else {
        rule.lastIndex = 0;
        if (rule.test(entry)) return true;
      }
    }
  }
  return false;
}

function checkClaims(body, opts) {
  if (typeof body !== 'string' && !plain(body)) reject('invalid payload');
  checkTime(body, opts);
  if (opts.audience && !includesAudience(own(body, 'aud'), opts.audience)) {
    reject('jwt audience invalid. expected: ' + opts.audience.join(' or '));
  }
  if (opts.issuer && !opts.issuer.includes(own(body, 'iss'))) {
    reject('jwt issuer invalid. expected: ' + opts.issuer.join(','));
  }
  for (const field of Object.keys(exact)) {
    if (opts[field] !== undefined && opts[field] !== own(body, exact[field])) {
      reject('jwt ' + field + ' invalid. expected: ' + opts[field]);
    }
  }
}

function verificationKey(alg, input, permitted) {
  if (!algorithms.has(alg)) reject('invalid algorithm');
  if (alg === 'none') {
    if (input != null) reject('none algorithm requires a null key');
    if (!permitted?.includes('none')) reject('invalid algorithm');
    return null;
  }
  let key;
  try { key = keys.material(input, false); }
  catch { reject('secretOrPublicKey is not valid key material'); }
  if (!(permitted ?? keys.defaults(key)).includes(alg)) reject('invalid algorithm');
  try { keys.validate(alg, key, false); }
  catch (error) {
    if (error.message.startsWith('secretOrPublicKey must')) reject(error.message);
    throw error;
  }
  return key;
}

function request(token, options) {
  const opts = policy(options);
  if (!token) reject('jwt must be provided');
  if (typeof token !== 'string') reject('jwt must be a string');
  const parts = read(token, undefined, true);
  if (!parts) reject(token.split('.', 4).length === 3 ? 'invalid token' : 'jwt malformed');
  return { token, opts, parts };
}

function finish({ token, opts, parts }, input) {
  if (parts.signature === '') {
    if (input) reject('jwt signature is required');
    if (!opts.algorithms) reject('please specify "none" in "algorithms" to verify unsigned tokens');
  } else if (!input) reject('secret or public key must be provided');
  const alg = parts.header.alg;
  const key = verificationKey(alg, input, opts.algorithms);
  if (!jws.verify(token, alg, key)) reject('invalid signature');
  checkClaims(parts.payload, opts);
  return opts.complete ? parts : parts.payload;
}

function deliver(state, key, callback) {
  let value;
  try { value = finish(state, key); }
  catch (error) { return callback(error); }
  return callback(null, value);
}

module.exports = function verify(token, key, options, callback) {
  if (typeof options === 'function') return verify(token, key, undefined, options);
  const resolver = typeof key === 'function';
  if (callback === undefined) {
    if (resolver) reject('verify must be called asynchronous if secret or public key is provided as a callback');
    return finish(request(token, options), key);
  }
  if (typeof callback !== 'function') throw new TypeError('callback must be a function');
  let state;
  try { state = request(token, options); }
  catch (error) { return callback(error); }
  if (!resolver) return deliver(state, key, callback);

  // Consume the callback before invoking it. A reentrant or repeated resolver
  // cannot settle the request twice, even if the caller throws.
  let waiting = callback;
  function accept(error, result) {
    const next = waiting;
    if (!next) return;
    waiting = null;
    if (error) {
      const reason = error.message ?? String(error);
      return next(new JsonWebTokenError('error in secret or public key callback: ' + reason, error));
    }
    return deliver(state, result, next);
  }
  try { return key(structuredClone(state.parts.header), accept); }
  catch (error) {
    if (!waiting) throw error;
    return accept(error);
  }
};
