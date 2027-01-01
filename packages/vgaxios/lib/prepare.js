'use strict';

const {Agent} = require('node:https');
const {Readable} = require('node:stream');
const {randomUUID} = require('node:crypto');
const extend = require('vextend');
const {headersFrom, isStream} = require('./transport');
const {validateRetryConfig} = require('./retry');
const {defaultErrorRedactor} = require('./common');

function mergeHeaders(base, ...layers) {
  const target = base instanceof Headers ? base : headersFrom(base);
  for (const source of layers) {
    if (source == null) continue;
    const fields = headersFrom(source);
    fields.forEach((value, key) => {
      if (key !== 'set-cookie') target.set(key, value);
    });
    for (const cookie of fields.getSetCookie()) target.append('set-cookie', cookie);
  }
  return target;
}

function destination({url, baseURL, baseUrl, params, paramsSerializer}) {
  if (!url) throw new Error('URL is required.');
  const target = new URL(url, baseURL || baseUrl);
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) {
    throw new TypeError('Expected an HTTP(S) URL without embedded credentials');
  }
  if (params) {
    const query = paramsSerializer ? paramsSerializer(params).replace(/^\?/, '') : String(new URLSearchParams(params));
    if (query) target.search += (target.search ? '&' : '') + query;
  }
  return target;
}

function bypass(url, rule) {
  if (rule instanceof URL) return rule.origin === url.origin;
  if (rule instanceof RegExp) return new RegExp(rule.source, rule.flags).test(url.href);
  if (typeof rule !== 'string') return false;
  if (rule.startsWith('*.')) rule = rule.slice(1);
  if (rule.startsWith('.')) return url.hostname.endsWith(rule.toLowerCase());
  return rule === '*' || rule === url.href || rule === url.origin ||
    rule.toLowerCase() === url.host || rule.toLowerCase() === url.hostname;
}

function assignAgent(options, cache) {
  if (options.agent !== undefined) return;
  const {url, cert, key, noProxy = []} = options;
  const env = process.env;
  let proxy = options.proxy || env.HTTPS_PROXY || env.https_proxy || env.HTTP_PROXY || env.http_proxy;
  if (proxy) {
    const rules = (env.NO_PROXY ?? env.no_proxy ?? '').split(',');
    if (noProxy.some(value => bypass(url, value)) || rules.some(value => bypass(url, value.trim()))) proxy = null;
  }
  if (!proxy && !(cert && key)) return;
  const id = JSON.stringify(proxy ? ['proxy', String(proxy), cert || null, key || null] : ['tls', cert, key]);
  if (!cache.has(id)) {
    const identity = cert && key ? {cert, key} : {};
    if (proxy) {
      // The optional identity belongs to the final TLS connection only.
      const {HttpsProxyAgent} = require('vhttps-proxy-agent');
      class Tunnel extends HttpsProxyAgent {
        connect(req, opts) { return super.connect(req, {...opts, ...identity}); }
      }
      cache.set(id, new Tunnel(proxy));
    } else cache.set(id, new Agent(identity));
  }
  options.agent = cache.get(id);
}

async function* multipart(parts, boundary) {
  for (const {headers, content} of parts) {
    const type = headers.get('content-type') || 'application/octet-stream';
    yield '--' + boundary + '\r\nContent-Type: ' + type + '\r\n\r\n';
    if (typeof content === 'string') yield content;
    else if (ArrayBuffer.isView(content)) yield Buffer.from(content.buffer, content.byteOffset, content.byteLength);
    else yield* content;
    yield '\r\n';
  }
  yield '--' + boundary + '--';
}

function payload(client, options) {
  const {data, headers, paramsSerializer} = options;
  if (options.multipart?.length) {
    const boundary = randomUUID();
    const parts = options.multipart.map(part => ({content: part.content, headers: headersFrom(part.headers)}));
    headers.set('content-type', 'multipart/related; boundary=' + boundary);
    return Readable.from(client.getMultipartRequest(parts, boundary), {objectMode:false});
  }
  if (data === undefined) return options.body;
  if (typeof data === 'string' || data instanceof String || ArrayBuffer.isView(data) ||
      data instanceof ArrayBuffer || isStream(data) || data instanceof URLSearchParams ||
      data instanceof FormData || data instanceof Blob) return data;
  if (data && typeof data === 'object' && /^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(headers.get('content-type'))) {
    return paramsSerializer ? paramsSerializer(data) : new URLSearchParams(data);
  }
  if (!headers.has('content-type')) headers.set('content-type', 'application/json');
  return JSON.stringify(data);
}

const success = code => code >= 200 && code <= 299;
async function prepare(client, input) {
  const {defaults, agentCache} = client;
  const request = extend(true, {}, defaults, input);
  request.url = destination(request);
  request.method = request.method?.toUpperCase() || 'GET';
  request.headers = defaults.headers && input.headers
    ? mergeHeaders(headersFrom(defaults.headers), input.headers)
    : headersFrom(input.headers ?? defaults.headers);
  request.validateStatus ||= success;
  request.responseType ||= 'unknown';
  if (request.responseType === 'json' && !request.headers.has('accept')) request.headers.set('accept', 'application/json');
  if (request.redirect !== undefined && !['manual', 'error', 'follow'].includes(request.redirect)) throw new TypeError('Invalid redirect mode');
  for (const [key, alias] of [['follow','maxRedirects'], ['size','maxContentLength']]) {
    if (request[alias] !== undefined) request[key] = request[alias];
    const n = request[key];
    if (n !== undefined && !(Number.isSafeInteger(n) && n >= 0)) throw new RangeError(key + ' must be a nonnegative safe integer');
  }
  const ms = request.timeout;
  if (ms !== undefined && !(Number.isInteger(ms) && ms >= 0 && ms <= 2147483647)) throw new RangeError('Invalid timeout');
  if (request.retryConfig || request.retry) {
    request.retryConfig ??= {};
    validateRetryConfig(request.retryConfig);
    request.retryConfig.timeOfFirstRequest ??= Date.now();
  }
  if (request.errorRedactor !== false && typeof request.errorRedactor !== 'function') request.errorRedactor = defaultErrorRedactor;
  assignAgent(request, agentCache);
  const body = payload(client, request);
  if (body !== undefined) request.body = body;
  if (body != null) request.duplex ??= 'half';
  return request;
}

module.exports = {mergeHeaders, multipart, prepare};
