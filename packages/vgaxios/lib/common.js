'use strict';

const extend = require('vextend');
const {pkg} = require('./util');
const {headersFrom} = require('./transport');
const brand = Symbol.for('gaxios-gaxios-error');

function copy(item) {
  if (!item || typeof item !== 'object') return item;
  if (item instanceof URL) return new URL(item.href);
  if (item instanceof Headers) return headersFrom(item);
  if (item instanceof URLSearchParams) return new URLSearchParams(item);
  if (item instanceof FormData) {
    const form = new FormData();
    item.forEach((field, key) => form.append(key, field));
    return form;
  }
  if (Array.isArray(item)) return extend(true, [], item);
  if (Object.getPrototypeOf(item) === Object.prototype || Object.getPrototypeOf(item) === null) return extend(true, {}, item);
  return item;
}

function snapshotOptions(source = {}) {
  const output = extend(true, {}, source);
  for (const key of ['url','headers','params','data','body']) {
    if (source[key] !== undefined && source[key] === output[key]) output[key] = copy(source[key]);
  }
  return output;
}

function responseSnapshot(source) {
  // Never tee a response just to describe an error. The client already read data.
  let result;
  if (source instanceof Response) {
    result = new Response(null, {headers:headersFrom(source.headers), status:source.status, statusText:source.statusText});
    for (const key of ['type','url','bodyUsed','redirected']) {
      Object.defineProperty(result, key, {configurable:true, value:source[key]});
    }
  } else result = {...copy(source), headers:copy(source.headers)};
  result.config = snapshotOptions(source.config);
  if (source.data instanceof ArrayBuffer) {
    const text = new TextDecoder().decode(source.data);
    try { result.data = JSON.parse(text); } catch { result.data = text; }
  } else if (Object.hasOwn(source, 'data')) result.data = copy(source.data);
  return result;
}

class GaxiosError extends Error {
  static [Symbol.hasInstance](value) {
    return value?.[brand] === pkg.version || super[Symbol.hasInstance](value);
  }
  constructor(message, config, response, cause) {
    super(message, {cause});
    this[brand] = pkg.version;
    this.config = snapshotOptions(config);
    this.response = response ? responseSnapshot(response) : undefined;
    if (response) this.status = response.status;
    this.error = cause instanceof Error ? cause : undefined;
    const code = cause instanceof DOMException ? cause.name : cause?.code ?? cause?.cause?.code;
    if (typeof code === 'string' || typeof code === 'number') this.code = code;
  }
  static extractAPIErrorFromResponse({data, status, statusText}, fallback = 'The request failed') {
    const result = {message: typeof data === 'string' ? data : fallback, code:status, status:statusText};
    const fault = data && Object.hasOwn(data, 'error') && data.error;
    if (typeof fault === 'string') result.message = fault;
    if (!fault || typeof fault !== 'object') return result;
    if (typeof fault.message === 'string') result.message = fault.message;
    if (typeof fault.status === 'string') result.status = fault.status;
    if (typeof fault.code === 'number') result.code = fault.code;
    if (Array.isArray(fault.errors)) {
      const reasons = fault.errors.flatMap(row => typeof row?.message === 'string' ? [row.message] : []);
      result.message = reasons.join('\n') || result.message;
    }
    return {...copy(fault), ...result};
  }
}

const marker = '<<REDACTED> - See `errorRedactor` option in `gaxios` for configuration>.';
const credentials = /secret|^(?:(?:access_|refresh_|id_)?token|grant_type|assertion|password)$/i;
const privateHeader = /secret|^(?:cookie|set-cookie|authentication|(?:proxy-)?authorization|x-goog-api-key)$/i;
function mask(fields, pattern) {
  if (!fields || typeof fields !== 'object') return;
  if (fields instanceof Headers || fields instanceof FormData || fields instanceof URLSearchParams) {
    for (const key of new Set(fields.keys())) if (pattern.test(key)) fields.set(key, marker);
  } else if (Array.isArray(fields)) {
    for (const pair of fields) if (Array.isArray(pair) && pattern.test(pair[0])) pair[1] = marker;
  } else {
    for (const key of Object.keys(fields)) if (pattern.test(key)) fields[key] = marker;
  }
}
function scrub(owner, isResponse = false) {
  if (!owner) return;
  mask(owner.headers, privateHeader);
  mask(owner.params, credentials);
  for (const field of isResponse ? ['data'] : ['body','data']) {
    const value = owner[field];
    if (typeof value === 'string') {
      if (/secret|(?:grant_type|assertion|access_token|refresh_token|id_token|password)["']?\s*[:=]/i.test(value)) owner[field] = marker;
    } else mask(value, credentials);
  }
  if (!isResponse && owner.url) {
    try {
      const url = new URL(owner.url);
      mask(url.searchParams, credentials);
      owner.url = owner.url instanceof URL ? url : url.href;
    } catch { /* An adapter may supply a relative path. */ }
  }
}
function defaultErrorRedactor(error) {
  scrub(error.config);
  scrub(error.response?.config);
  scrub(error.response, true);
  return error;
}

module.exports = {GaxiosError, GAXIOS_ERROR_SYMBOL:brand, defaultErrorRedactor, snapshotOptions};
