'use strict';

const BASE_PATH = '/computeMetadata/v1';
const HOST_ADDRESS = 'http://169.254.169.254';
const SECONDARY_HOST_ADDRESS = 'http://metadata.google.internal.';
const HEADER_NAME = 'Metadata-Flavor';
const HEADER_VALUE = 'Google';
const routeFields = new Set(['params','headers','timeout','signal','maxContentLength']);
const single = new Set([...routeFields, 'property']);
const batch = new Set([...routeFields, 'metadataKey','noResponseRetries','fastFail']);

function invalid(field) { throw new TypeError('Invalid metadata ' + field); }
function record(input, fields) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) invalid('options');
  const output = Object.create(null);
  for (const name of Object.keys(input)) {
    if (name === 'qs') throw new TypeError("'qs' is not a valid configuration option. Please use 'params' instead.");
    if (!fields.has(name)) throw new TypeError('Unknown metadata configuration option');
    output[name] = input[name];
  }
  return output;
}
function bound(n, low, high, field) {
  if (!(Number.isSafeInteger(n) && n >= low && n <= high)) throw new RangeError('Invalid metadata ' + field);
  return n;
}
let cachedHost;
function origin(raw) {
  if (raw === cachedHost?.input) return cachedHost.origin;
  if (raw.length > 8192 || /[\s\\?#]/.test(raw)) invalid('host');
  let server;
  try { server = new URL(raw.includes('://') ? raw : 'http://' + raw); }
  catch { invalid('host'); }
  if (server.username || server.password || !/^https?:$/.test(server.protocol) || server.pathname !== '/') invalid('host');
  cachedHost = {input:raw, origin:server.origin};
  return server.origin;
}
function validatePath(key) {
  if (typeof key !== 'string' || !key || key.length > 8192 || /^[/?]/.test(key) || /[\x00-\x20\x7f#\\]/.test(key)) invalid('property');
  const path = key.split('?',1)[0];
  for (const part of path.split('/')) {
    let decoded;
    try { decoded = decodeURIComponent(part); } catch { invalid('property'); }
    if (/^\.\.?$|[\\/\x00-\x20\x7f]/.test(decoded)) invalid('property');
  }
}
let previousPath;
function addresses(key, pair) {
  if (previousPath === undefined || previousPath !== key) {
    validatePath(key);
    previousPath = key;
  }
  const host = process.env.GCE_METADATA_IP || process.env.GCE_METADATA_HOST;
  const suffix = BASE_PATH + '/' + key;
  if (host) return [origin(host) + suffix];
  return pair ? [HOST_ADDRESS + suffix, SECONDARY_HOST_ADDRESS + suffix] : [HOST_ADDRESS + suffix];
}
function fields(input) {
  const out = Object.create(null);
  out['metadata-flavor'] = HEADER_VALUE;
  if (input === undefined) return out;
  if (input === null || typeof input !== 'object') invalid('headers');
  if (input[Symbol.iterator]) {
    try { input = Object.fromEntries(new Headers(input)); }
    catch { invalid('headers'); }
  }
  for (const [name, value] of Object.entries(input)) {
    const key = name.toLowerCase();
    if (!/^[a-z0-9!#$%&'*+.^_|\x60~-]+$/i.test(key)) invalid('headers');
    if (key === 'host' || (key === 'metadata-flavor' && value !== HEADER_VALUE)) invalid('routing header');
    if (value === undefined) continue;
    const items = Array.isArray(value) ? [...value] : [value];
    for (const item of items) {
      if (!['string','number'].includes(typeof item) || /[^\t\x20-\x7e\x80-\xff]/.test(item)) invalid('header value');
    }
    out[key] = Array.isArray(value) ? items : value;
  }
  return out;
}
function parameters(input) {
  if (input === undefined) return;
  if (!input || Array.isArray(input) || typeof input !== 'object') invalid('params');
  const params = Object.assign(Object.create(null), input);
  if (Object.values(params).some(value => typeof value !== 'string')) invalid('params');
  return params;
}

function plan(key, input, defaultTimeout) {
  const {signal, fastFail = false} = input;
  if (typeof fastFail !== 'boolean') invalid('fastFail option');
  if (signal !== undefined && (typeof signal?.aborted !== 'boolean' ||
      typeof signal.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function')) invalid('signal');
  return {
    key, signal, urls:addresses(key, fastFail), headers:fields(input.headers), params:parameters(input.params),
    timeout:bound(input.timeout ?? defaultTimeout, 1, 3600000, 'timeout'),
    limit:bound(input.maxContentLength ?? 16777216, 1, 67108864, 'maxContentLength'),
    retries:bound(input.noResponseRetries ?? 3, 0, 10, 'retry count'),
  };
}
function lookup(area, input = {}, timeout) {
  const options = typeof input === 'string' ? {property:input} : record(input, single);
  const {property = ''} = options;
  if (typeof property !== 'string' || property.startsWith('/')) invalid('property');
  return plan(property ? area + '/' + property : area, options, timeout);
}
function group(entries, timeout) {
  if (!Array.isArray(entries) || entries.length > 1024) invalid('bulk length');
  const keys = new Set();
  return Array.from(entries, entry => {
    const item = record(entry, batch);
    if (keys.has(item.metadataKey)) throw new TypeError('Duplicate metadata bulk key');
    keys.add(item.metadataKey);
    return plan(item.metadataKey, item, timeout);
  });
}
module.exports = {BASE_PATH,HOST_ADDRESS,SECONDARY_HOST_ADDRESS,HEADER_NAME,HEADER_VALUE,lookup,group,plan};
