'use strict';

const {isStream} = require('./transport');
const scalar = ['retryDelay','retryDelayMultiplier','totalTimeout','maxRetryDelay','timeOfFirstRequest'];
const counts = ['retry','noResponseRetries','currentRetryAttempt'];
const statusRange = pair => Array.isArray(pair) && pair.length === 2 &&
  Number.isInteger(pair[0]) && Number.isInteger(pair[1]) && 100 <= pair[0] && pair[0] <= pair[1] && pair[1] <= 599;

function validateRetryConfig(policy) {
  if (!policy || typeof policy !== 'object' || Array.isArray(policy)) throw new TypeError('retryConfig must be an object');
  for (const fields of [scalar, counts]) {
    const accepts = fields === scalar ? Number.isFinite : Number.isSafeInteger;
    for (const field of fields) {
      const n = policy[field];
      if (n != null && (!accepts(n) || n < 0)) throw new RangeError('Invalid retry ' + field);
    }
  }
  const {httpMethodsToRetry: verbs, statusCodesToRetry: pairs} = policy;
  if (verbs !== undefined && !(Array.isArray(verbs) && verbs.every(v => typeof v === 'string'))) throw new TypeError('httpMethodsToRetry must contain strings');
  if (pairs !== undefined && !(Array.isArray(pairs) && pairs.every(statusRange))) throw new TypeError('Invalid retry status ranges');
  for (const field of ['onRetryAttempt','shouldRetry','retryBackoff']) {
    if (policy[field] !== undefined && typeof policy[field] !== 'function') throw new TypeError(field + ' must be callable');
  }
}
function abortReason(signal) {
  return signal.reason instanceof Error ? signal.reason :
    Object.assign(new Error(String(signal.reason ?? 'Request aborted')), {name:'AbortError', code:'AbortError'});
}
const expired = () => Object.assign(new Error('Retry budget exhausted'), {code:'ETIMEDOUT'});
function remaining(policy) {
  return policy?.totalTimeout == null ? Infinity : policy.totalTimeout - (Date.now() - policy.timeOfFirstRequest);
}
function defaults(policy) {
  policy.retry ??= 3;
  policy.currentRetryAttempt ??= 0;
  policy.noResponseRetries ??= 2;
  policy.timeOfFirstRequest ??= Date.now();
  policy.totalTimeout ??= Number.MAX_SAFE_INTEGER;
  policy.maxRetryDelay ??= Number.MAX_SAFE_INTEGER;
  policy.retryDelayMultiplier ??= 2;
  policy.httpMethodsToRetry ??= ['GET','HEAD','PUT','OPTIONS','DELETE'];
  policy.statusCodesToRetry ??= [[100,199],[408,408],[429,429],[500,599]];
}
function eligible(error, policy) {
  if (policy.shouldRetry) return policy.shouldRetry(error);
  const status = error.response?.status;
  return policy.httpMethodsToRetry.some(m => m.toUpperCase() === error.config.method?.toUpperCase()) &&
    (!status || policy.statusCodesToRetry.some(([low, high]) => low <= status && status <= high));
}

async function getRetryConfig(error, signal) {
  const config = error.config;
  const stop = {shouldRetry:false, config};
  if (!config || !(config.retry || config.retryConfig)) return stop;
  const policy = config.retryConfig ??= {};
  validateRetryConfig(policy);
  defaults(policy);
  if (signal?.aborted || isStream(config.body)) return stop;
  if (error.name === 'AbortError' || error.error?.name === 'AbortError' && error.code !== 'TimeoutError') return stop;
  const n = policy.currentRetryAttempt;
  const budget = remaining(policy);
  if (n >= policy.retry || (!error.response && n >= policy.noResponseRetries) || budget <= 0) return stop;

  // Keep user-supplied decisions and backoff inside the same deadline as I/O.
  let deadline, timer, abort;
  const interrupted = new Promise((_, reject) => {
    abort = () => reject(abortReason(signal));
    signal?.addEventListener('abort', abort, {once:true});
    if (budget <= 2147483647) deadline = setTimeout(() => reject(expired()), Math.ceil(budget));
  });
  const bounded = value => Promise.race([value, interrupted]);
  try {
    if (!await bounded(eligible(error, policy))) return stop;
    const backoff = n ? Math.max(0, (policy.retryDelayMultiplier ** n - 1) * 500) : policy.retryDelay ?? 100;
    const ms = Math.min(backoff, policy.maxRetryDelay, 2147483647);
    if (ms >= remaining(policy)) return stop;
    policy.currentRetryAttempt++;
    if (policy.onRetryAttempt) await bounded(policy.onRetryAttempt(error));
    if (signal?.aborted) throw abortReason(signal);
    await bounded(policy.retryBackoff ? policy.retryBackoff(error, ms) : new Promise(resolve => {timer = setTimeout(resolve, ms);}));
    return remaining(policy) > 0 ? {shouldRetry:true, config} : stop;
  } finally {
    clearTimeout(timer);
    clearTimeout(deadline);
    signal?.removeEventListener('abort', abort);
  }
}

module.exports = {validateRetryConfig, getRetryConfig, abortReason, expired, remaining};
