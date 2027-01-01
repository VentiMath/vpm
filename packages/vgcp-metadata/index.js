'use strict';

// Google metadata service conventions, Copyright 2018 Google LLC, Apache-2.0.
// VPM plans validated routes before opening connections.
const transport = require('vgaxios');
const json = require('vjson-bigint')({maxLength:67108864});
const logging = require('vgoogle-logging-utils');
const residency = require('./residency');
const route = require('./route');

const network = new Set(['EHOSTDOWN','EHOSTUNREACH','ENETUNREACH','ENOENT','ENOTFOUND',
  'ECONNREFUSED','ECONNRESET','ETIMEDOUT','EAI_AGAIN']);
const flavorMismatch = Symbol('unexpected metadata server');

// Report a network failure only if every branch is recognized. Keep arbitrary
// causes, endpoint names, token bodies and response headers out of diagnostics.
function classify(root) {
  const pending = [[root, 0]];
  const seen = new Set();
  let result;
  while (pending.length) {
    const [error, depth] = pending.pop();
    if (!error || typeof error !== 'object' || seen.has(error) || depth > 20 || seen.size === 64) return;
    seen.add(error);
    if (Array.isArray(error.errors)) {
      if (!error.errors.length || error.errors.length + pending.length + seen.size > 64) return;
      for (let i = error.errors.length - 1; i >= 0; --i) pending.push([error.errors[i],depth+1]);
      continue;
    }
    const {code,name,type} = error;
    if (network.has(code)) result ??= code;
    else if (code === 'ConnectionRefused' || code === 'FailedToOpenSocket') result ??= 'ECONNREFUSED';
    else if (['TimeoutError','AbortError'].includes(name) || ['TimeoutError','AbortError'].includes(code) ||
      ['aborted','request-timeout','body-timeout'].includes(type)) result ??= 'ETIMEDOUT';
    else if (code === undefined || code === '') pending.push([error.cause ?? error.error,depth+1]);
    else return;
  }
  return result;
}

function failure(cause, code) {
  const status = cause?.response?.status ?? cause?.status;
  const valid = Number.isInteger(status) && status >= 100 && status < 600;
  const message = valid ? 'Metadata request failed (HTTP ' + status + ')' : 'Metadata request failed';
  const error = new transport.GaxiosError(message, {}, valid ? {status, data:'', config:{}, headers:{}, statusText:''} : undefined);
  error.code = code ?? (cause === flavorMismatch ? 'ERR_METADATA_FLAVOR' : classify(cause) ?? 'ERR_METADATA_REQUEST');
  return error;
}
function retryable(error) {
  const status = error.response?.status;
  if (status === undefined) return Boolean(classify(error));
  return status === 429 || status === 408 || (status >= 500 && status <= 599) || (status >= 100 && status < 200);
}
function parse(content) {
  if (typeof content !== 'string' || !/^\s*(?:[-0-9\[{"]|true\s*$|false\s*$|null\s*$)/.test(content)) return content;
  try { return json.parse(content); }
  catch (error) {
    if (error instanceof SyntaxError) return content;
    throw error;
  }
}

async function retrieve(plan, groupSignal) {
  const {signal, timeout, headers, params, limit, retries, urls} = plan;
  if (signal?.aborted || groupSignal?.aborted) throw failure(null, 'ERR_CANCELED');
  const local = new AbortController();
  const {promise, reject} = Promise.withResolvers();
  const cancel = () => reject('ERR_CANCELED');
  signal?.addEventListener('abort', cancel, {once:true});
  groupSignal?.addEventListener('abort', cancel, {once:true});
  const timer = setTimeout(() => reject('ETIMEDOUT'), timeout);
  let received = false;
  async function query(url) {
    const response = await transport.request({
      url, headers, params, timeout, signal:local.signal, maxContentLength:limit,
      responseType:'text', maxRedirects:0, noProxy:['*'],
      retryConfig:{retry:3, totalTimeout:timeout, noResponseRetries:retries, shouldRetry:retryable},
    });
    const h = response.headers;
    if ((h?.get?.('metadata-flavor') ?? h?.['metadata-flavor']) !== route.HEADER_VALUE) throw flavorMismatch;
    return response.data;
  }
  try {
    logging.log('gcp-metadata').debug('Metadata request started');
    const request = urls.length === 1 ? query(urls[0]) : Promise.any(urls.map(query));
    const response = await Promise.race([request, promise]);
    received = true;
    const value = parse(response);
    logging.log('gcp-metadata').debug('Metadata request completed');
    return value;
  } catch (error) {
    throw failure(error, error === 'ERR_CANCELED' || error === 'ETIMEDOUT' ? error : undefined);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
    groupSignal?.removeEventListener('abort', cancel);
    if (urls.length > 1 || signal?.aborted || groupSignal?.aborted || !received) local.abort();
  }
}

function accessor(area) {
  return async options => retrieve(route.lookup(area, options, requestTimeout()));
}
async function bulk(properties) {
  const plans = route.group(properties, requestTimeout());
  const output = Object.create(null);
  const batch = new AbortController();
  let next = 0;
  async function worker() {
    while (next < plans.length && !batch.signal.aborted) {
      const plan = plans[next++];
      try { output[plan.key] = await retrieve(plan, batch.signal); }
      catch (error) { batch.abort(); throw error; }
    }
  }
  await Promise.all(Array.from({length:Math.min(16,plans.length)},worker));
  return output;
}

function setGCPResidency(value = null) {
  if (value !== null && typeof value !== 'boolean') throw new TypeError('GCP residency must be a boolean or null');
  exports.gcpResidencyCache = value ?? residency.detectGCPResidency();
}
function getGCPResidency() {
  if (exports.gcpResidencyCache === null) setGCPResidency();
  return exports.gcpResidencyCache;
}
function requestTimeout() { return getGCPResidency() ? 60000 : 3000; }

let last;
async function probe(retries) {
  try {
    await retrieve(route.plan('instance',{noResponseRetries:retries,fastFail:true},requestTimeout()));
    return true;
  } catch (error) {
    if (process.env.DEBUG_AUTH) console.info(new Error('Metadata detection failed'));
    if (!network.has(error.code) && error.status !== 404 && error.code !== 'ERR_CANCELED') {
      process.emitWarning('Metadata detection received unexpected error','MetadataLookupWarning');
    }
    return false;
  }
}
async function isAvailable() {
  const env = process.env;
  const mode = env.METADATA_SERVER_DETECTION?.trim().toLowerCase();
  switch (mode) {
    case 'bios-only': return getGCPResidency();
    case 'assume-present': return true;
    case 'none': return false;
    case 'ping-only': case '': case undefined: break;
    default: throw new RangeError('Unknown METADATA_SERVER_DETECTION value');
  }
  const count = env.DETECT_GCP_RETRIES || '0';
  if (!/^(?:[0-9]|10)$/.test(count)) throw new RangeError('Invalid metadata detection retry count');
  const ip = env.GCE_METADATA_IP, host = env.GCE_METADATA_HOST;
  if (!last || mode !== last.mode || ip !== last.ip || host !== last.host || count !== last.count) {
    last = {mode, ip, host, count, result:probe(Number(count))};
  }
  return last.result;
}

exports.BASE_PATH = route.BASE_PATH;
exports.HOST_ADDRESS = route.HOST_ADDRESS;
exports.SECONDARY_HOST_ADDRESS = route.SECONDARY_HOST_ADDRESS;
exports.HEADER_NAME = route.HEADER_NAME;
exports.HEADER_VALUE = route.HEADER_VALUE;
exports.HEADERS = Object.freeze({[route.HEADER_NAME]:route.HEADER_VALUE});
exports.METADATA_SERVER_DETECTION = Object.freeze({
  'assume-present': "don't try to ping the metadata server, but assume it's present",
  none: "don't try to ping the metadata server, but don't try to use it either",
  'bios-only': "treat the result of a BIOS probe as canonical (don't fall back to pinging)",
  'ping-only': 'skip the BIOS probe, and go straight to pinging',
});
exports.instance = accessor('instance');
exports.project = accessor('project');
exports.universe = accessor('universe');
exports.bulk = bulk;
exports.isAvailable = isAvailable;
exports.resetIsAvailableCache = () => { last = undefined; };
exports.gcpResidencyCache = null;
exports.setGCPResidency = setGCPResidency;
exports.getGCPResidency = getGCPResidency;
exports.requestTimeout = requestTimeout;
exports.GCE_LINUX_BIOS_PATHS = residency.GCE_LINUX_BIOS_PATHS;
exports.isGoogleCloudServerless = residency.isGoogleCloudServerless;
exports.isGoogleComputeEngineLinux = residency.isGoogleComputeEngineLinux;
exports.isGoogleComputeEngineMACAddress = residency.isGoogleComputeEngineMACAddress;
exports.isGoogleComputeEngine = residency.isGoogleComputeEngine;
exports.detectGCPResidency = residency.detectGCPResidency;
