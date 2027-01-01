'use strict';

// Fetch 2 transport for callers that need a Node socket agent or Node streams.
const {types} = require('node:util');
const http = require('node:http');
const https = require('node:https');
const { Readable, PassThrough } = require('node:stream');
const zlib = require('node:zlib');

// Fetch 2 exposes error fields as a plain-object record for tag-based consumers.
class FetchError extends Error {
  get [Symbol.toStringTag]() { return 'Object'; }
  constructor(message, type, system) {
    super(message);
    this.name = 'FetchError';
    this.type = type;
    if (system?.code) this.errno = this.code = system.code;
  }
}
class AbortError extends Error {
  get [Symbol.toStringTag]() { return 'Object'; }
  constructor(message = 'The user aborted a request.') {
    super(message);
    this.name = 'AbortError';
    this.type = 'aborted';
  }
}
function timeoutError(phase) {
  return new FetchError(phase + ' timeout', phase + '-timeout', {code: 'ETIMEDOUT'});
}
function bound(value, option, ceiling = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(value) || value < 0 || value > ceiling) {
    throw new RangeError('Invalid ' + option);
  }
  return value;
}

function field(name) {
  const text = String(name);
  http.validateHeaderName(text);
  return text.toLowerCase();
}
function checked(name, value) {
  const text = String(value);
  http.validateHeaderValue(name, text);
  return text;
}

// Keep original spelling and repeated fields for raw() and the wire. Iterators
// expose the coalesced, case-insensitive view, including mutations in forEach.
class Headers {
  #fields = new Map();
  constructor(source) {
    if (source == null) return;
    if (source instanceof Headers) {
      for (const [key, row] of source.#fields) {
        this.#fields.set(key, {name:row.name, values:row.values.slice()});
      }
    } else if (typeof source !== 'object') {
      throw new TypeError('Expected header fields');
    } else if (source[Symbol.iterator] != null) {
      for (const pair of source) {
        if (pair === null || typeof pair !== 'object') throw new TypeError('Expected header pair');
        const parts = [...pair];
        if (parts.length !== 2) throw new TypeError('Expected header pair');
        this.append(...parts);
      }
    } else {
      for (const key of Object.keys(source)) this.append(key, source[key]);
    }
  }
  append(name, value) {
    const key = field(name);
    const row = this.#fields.get(key);
    const text = checked(key, value);
    if (row) row.values.push(text);
    else this.#fields.set(key, {name:String(name), values:[text]});
  }
  set(name, value) {
    const key = field(name);
    this.#fields.set(key, {name:this.#fields.get(key)?.name ?? String(name), values:[checked(key,value)]});
  }
  has(name) { return this.#fields.has(field(name)); }
  get(name) { return this.#fields.get(field(name))?.values.join(', ') ?? null; }
  delete(name) { this.#fields.delete(field(name)); }
  raw() {
    const out = Object.create(null);
    for (const {name, values} of this.#fields.values()) out[name] = values.slice();
    return out;
  }
  *keys() {
    let last;
    while (true) {
      let next;
      for (const key of this.#fields.keys()) {
        if ((last === undefined || key > last) && (next === undefined || key < next)) next = key;
      }
      if (next === undefined) return;
      last = next;
      yield next;
    }
  }
  *entries() { for (const key of this.keys()) yield [key, this.get(key)]; }
  *values() { for (const key of this.keys()) yield this.get(key); }
  [Symbol.iterator]() { return this.entries(); }
  forEach(fn, context) {
    for (const [key,value] of this) fn.call(context, value, key, this);
  }
}
function createHeadersLenient(input) {
  const result = new Headers();
  for (const [name, values] of Object.entries(input)) {
    for (const value of Array.isArray(values) ? values : [values]) {
      try { result.append(name,value); } catch { /* Ignore invalid response fields. */ }
    }
  }
  return result;
}

class Blob extends globalThis.Blob {
  stream() { return Readable.fromWeb(super.stream()); }
  slice(...args) {
    const part = super.slice(...args);
    return new Blob([part], {type:part.type});
  }
}
const isPipe = value => typeof value?.pipe === 'function';
const isBlob = value => value instanceof globalThis.Blob ||
  (typeof value?.arrayBuffer === 'function' && typeof value.stream === 'function' &&
   typeof value.type === 'string' && Number.isSafeInteger(value.size));
const isParams = value => value instanceof URLSearchParams ||
  (typeof value?.getAll === 'function' && typeof value.sort === 'function' &&
   typeof value.append === 'function' && typeof value.delete === 'function' &&
   typeof value.has === 'function' && typeof value.set === 'function');
function extractContentType(value) {
  if (value == null || ArrayBuffer.isView(value) || types.isArrayBuffer(value)) return null;
  if (isBlob(value)) return value.type || null;
  if (typeof value.getBoundary === 'function') return 'multipart/form-data;boundary=' + value.getBoundary();
  if (isPipe(value)) return null;
  return isParams(value) ? 'application/x-www-form-urlencoded;charset=UTF-8' : 'text/plain;charset=UTF-8';
}
function getTotalBytes({body}) {
  if (body == null) return 0;
  if (Buffer.isBuffer(body)) return body.length;
  if (isBlob(body)) return body.size;
  if (body.hasKnownLength?.() && typeof body.getLengthSync === 'function') return body.getLengthSync();
  return null;
}
function normalize(value) {
  if (value == null) return null;
  if (Buffer.isBuffer(value) || isPipe(value) || isBlob(value)) return value;
  if (ArrayBuffer.isView(value)) return Buffer.from(value.buffer,value.byteOffset,value.byteLength);
  if (types.isArrayBuffer(value)) return Buffer.from(value);
  if (typeof value.getReader === 'function') return Readable.fromWeb(value);
  return Buffer.from(String(value));
}
const failure = new WeakMap();
function remember(error) { failure.set(this,error); }
function bodyError(error) {
  if (error instanceof FetchError || error instanceof AbortError) return error;
  const message = error?.code === 'ERR_STREAM_PREMATURE_CLOSE' ? 'Premature close' : 'Invalid response body';
  return new FetchError(message,'system',error);
}
function tooLarge() { return new FetchError('Response exceeds size limit','max-size'); }
function collect(owner, stream) {
  return new fetch.Promise((resolve,reject) => {
    let timer, length = 0, finished = false;
    const chunks = [];
    function settle(error) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      stream.removeListener('data', data);
      stream.removeListener('end', end);
      stream.removeListener('error', settle);
      stream.removeListener('close', close);
      if (error) {
        stream.destroy?.();
        reject(bodyError(error));
      } else {
        try { resolve(Buffer.concat(chunks,length)); } catch (err) { reject(bodyError(err)); }
      }
    }
    function close() { settle(new FetchError('Premature close','system',{code:'ERR_STREAM_PREMATURE_CLOSE'})); }
    function end() { settle(); }
    function data(chunk) {
      if (finished) return;
      if (typeof chunk !== 'string' && !(chunk instanceof Uint8Array)) {
        return settle(new TypeError('Expected byte chunks'));
      }
      length += typeof chunk === 'string' ? Buffer.byteLength(chunk) : chunk.byteLength;
      if (owner.size && length > owner.size) return settle(tooLarge());
      // Producers may overwrite their buffers on the next tick.
      chunks.push(Buffer.from(chunk));
    }
    if (failure.has(stream) || stream.errored) return settle(failure.get(stream) || stream.errored);
    if (stream.destroyed || stream.readableEnded) return close();
    if (owner.timeout) timer = setTimeout(() => settle(timeoutError('body')), owner.timeout);
    stream.once('close', close);
    stream.once('end', end);
    stream.once('error', settle);
    stream.on('data', data);
  });
}
function duplicate(owner) {
  if (owner.bodyUsed) throw new Error('Cannot clone a consumed body');
  const stream = owner.body;
  if (!isPipe(stream) || stream.getBoundary) return stream;
  const a = new PassThrough(), b = new PassThrough();
  a.on('error', remember);
  owner[streamSlot] = a;
  stream.on('error', err => { a.destroy(err); b.destroy(err); });
  stream.once('close', () => {
    if (!stream.readableEnded) {
      const err = new FetchError('Premature close','system',{code:'ERR_STREAM_PREMATURE_CLOSE'});
      a.destroy(err);
      b.destroy(err);
    }
  });
  const release = () => { if (a.destroyed && b.destroyed && !stream.readableEnded) stream.destroy(); };
  a.once('close',release);
  b.once('close',release);
  stream.pipe(a);
  stream.pipe(b);
  return b;
}

const streamSlot = Symbol('body'), used = Symbol('used');
class Body {
  #headers;
  get headers() { return this.#headers; }
  get body() { return this[streamSlot]; }
  get bodyUsed() { return this[used]; }
  constructor(value, options = {}) {
    this.size = bound(options.size ?? 0,'size');
    this.timeout = bound(options.timeout ?? 0,'timeout',2147483647);
    this[used] = false;
    this[streamSlot] = normalize(value);
    if (isPipe(this.body) && !this.body.listeners?.('error').includes(remember)) this.body.on('error',remember);
    this.#headers = new Headers(options.headers);
    if (!this.headers.has('content-type')) {
      const type = extractContentType(value);
      if (type) this.headers.set('Content-Type',type);
    }
  }
  buffer() {
    if (this.bodyUsed) return fetch.Promise.reject(new TypeError('Body already consumed'));
    this[used] = true;
    const value = this.body;
    if (value === null) return fetch.Promise.resolve(Buffer.alloc(0));
    if (isPipe(value)) return collect(this,value);
    if (this.size && getTotalBytes(this) > this.size) return fetch.Promise.reject(tooLarge());
    if (Buffer.isBuffer(value)) return fetch.Promise.resolve(value);
    return fetch.Promise.resolve(value.arrayBuffer()).then(bytes => Buffer.from(bytes));
  }
  arrayBuffer() { return this.buffer().then(bytes => new Uint8Array(bytes).buffer); }
  text() { return this.buffer().then(bytes => bytes.toString()); }
  json() {
    return this.text().then(text => {
      try { return JSON.parse(text); }
      catch { throw new FetchError('Invalid JSON response body','invalid-json'); }
    });
  }
  blob() { return this.buffer().then(bytes => new Blob([bytes], {type:this.headers.get('content-type') || ''})); }
  textConverted() {
    return this.buffer().then(bytes => {
      const hint = this.headers.get('content-type') || '';
      const meta = bytes.toString('latin1',0,1024);
      const encoding = /charset\s*=\s*["']?([\w.-]+)/i.exec(hint)?.[1] ||
        /<(?:meta\b[^>]*?charset|\?xml\b[^>]*?encoding)\s*=\s*["']?([\w.-]+)/i.exec(meta)?.[1] || 'utf8';
      return require('viconv-lite').decode(bytes, /^(gbk|gb2312)$/i.test(encoding) ? 'gb18030' : encoding);
    });
  }
}

class Request extends Body {
  #url;
  #method;
  #redirect;
  #signal;
  get url() { return this.#url; }
  get method() { return this.#method; }
  get redirect() { return this.#redirect; }
  get signal() { return this.#signal; }
  constructor(input, init = {}) {
    const parent = input instanceof Request ? input : null;
    const method = String(init.method ?? parent?.method ?? 'GET').toUpperCase();
    const value = init.body != null ? init.body : parent && duplicate(parent);
    if (value != null && (method === 'GET' || method === 'HEAD')) {
      throw new TypeError('Request with GET/HEAD method cannot have body');
    }
    super(value, {
      size:init.size ?? parent?.size,
      timeout:init.timeout ?? parent?.timeout,
      headers:init.headers ?? parent?.headers,
    });
    const raw = parent ? parent.url : String(input?.href ?? input);
    this.#url = URL.parse(raw)?.href ?? raw;
    this.#method = method;
    this.#redirect = init.redirect ?? parent?.redirect ?? 'follow';
    if (!['follow','manual','error'].includes(this.redirect)) throw new TypeError('Invalid redirect mode');
    this.#signal = 'signal' in init ? init.signal : parent?.signal ?? null;
    if (this.signal != null && (typeof this.signal.aborted !== 'boolean' ||
        typeof this.signal.addEventListener !== 'function' || typeof this.signal.removeEventListener !== 'function')) {
      throw new TypeError('Expected an AbortSignal');
    }
    this.follow = bound(init.follow ?? parent?.follow ?? 20, 'follow');
    this.counter = bound(init.counter ?? parent?.counter ?? 0, 'counter');
    this.agent = init.agent ?? parent?.agent;
    this.compress = init.compress ?? parent?.compress ?? true;
  }
  clone() { return new Request(this); }
}
class Response extends Body {
  #url;
  #status;
  #statusText;
  get url() { return this.#url; }
  get status() { return this.#status; }
  get statusText() { return this.#statusText; }
  constructor(value, init = {}) {
    super(value, init);
    this.#url = init.url ?? '';
    this.#status = init.status ?? 200;
    this.#statusText = init.statusText ?? http.STATUS_CODES[this.status] ?? '';
    this.counter = bound(init.counter ?? 0,'counter');
  }
  get ok() { return this.status >= 200 && this.status < 300; }
  get redirected() { return this.counter > 0; }
  clone() { return new Response(duplicate(this),this); }
}
for (const C of [Body, Headers, Request, Response]) {
  Object.defineProperty(C.prototype, Symbol.toStringTag, {value:C.name});
  for (const key of Object.getOwnPropertyNames(C.prototype)) {
    if (key !== 'constructor' && key !== 'raw') Object.defineProperty(C.prototype,key,{enumerable:true});
  }
}

function isRedirect(status) {
  return status === 301 || status === 302 || status === 303 || status === 307 || status === 308;
}
function redirect(req, from, status, headers) {
  if (!isRedirect(status)) return;
  if (req.redirect === 'error') throw new FetchError('Redirect disallowed','no-redirect');
  const location = headers.get('location');
  if (location == null) return;
  let target;
  try { target = new URL(location,from); }
  catch {
    if (req.redirect === 'manual') return;
    throw new FetchError('Invalid redirect URL','invalid-redirect');
  }
  if (req.redirect === 'manual') {
    headers.set('location',target.href);
    return;
  }
  if (req.counter >= req.follow) throw new FetchError('Maximum redirects reached','max-redirect');
  const forwarded = new Headers(req.headers);
  if (target.origin !== from.origin) {
    for (const name of ['authorization','proxy-authorization','cookie','cookie2','host','www-authenticate']) {
      forwarded.delete(name);
    }
  }
  const drop = status === 303 || (req.method === 'POST' && (status === 301 || status === 302));
  if (drop) {
    forwarded.delete('content-length');
    forwarded.delete('transfer-encoding');
  } else if (isPipe(req.body)) {
    throw new FetchError('Cannot replay a streaming body','unsupported-redirect');
  }
  return new Request(target, {
    agent:req.agent, signal:req.signal, size:req.size, timeout:req.timeout,
    follow:req.follow, compress:req.compress, redirect:req.redirect,
    body:drop ? null : req.body, method:drop ? 'GET' : req.method,
    headers:forwarded, counter:req.counter+1,
  });
}
function requestHeaders(req,agent) {
  const fields = new Headers(req.headers);
  if (!fields.has('accept')) fields.set('Accept','*/*');
  if (!fields.has('user-agent')) fields.set('User-Agent','node-fetch/2.7.0 (vnode-fetch)');
  if (req.compress && !fields.has('accept-encoding')) fields.set('Accept-Encoding','gzip,deflate');
  if (!agent && !fields.has('connection')) fields.set('Connection','close');
  if (!fields.has('transfer-encoding')) {
    const size = getTotalBytes(req);
    if (size !== null && (req.body !== null || req.method === 'POST' || req.method === 'PUT')) {
      fields.set('Content-Length',size);
    }
  }
  const raw = fields.raw();
  for (const name in raw) if (raw[name].length === 1) raw[name] = raw[name][0];
  return raw;
}

// Wait for the first nonempty deflate chunk before selecting its framing.
// All decoded bytes pass through one output stream, including an empty reply.
function pipeResponse(incoming, output, encoding) {
  let decoder;
  function start(transform) {
    decoder = transform;
    transform.once('error', error => output.destroy(bodyError(error)));
    transform.pipe(output);
    incoming.pipe(transform);
  }
  output.once('close', () => {
    decoder?.destroy();
    if (!incoming.readableEnded) incoming.destroy();
  });
  switch (encoding) {
    case 'gzip': case 'x-gzip':
      start(zlib.createGunzip({finishFlush:zlib.constants.Z_SYNC_FLUSH}));
      break;
    case 'br': start(zlib.createBrotliDecompress()); break;
    case 'x-deflate': case 'deflate':
      incoming.once('readable', function read() {
        const chunk = incoming.read();
        if (!chunk) {
          if (!incoming.readableEnded) incoming.once('readable',read);
          return;
        }
        incoming.unshift(chunk);
        start((chunk[0] & 15) === 8 ? zlib.createInflate() : zlib.createInflateRaw());
      });
      incoming.once('end', () => { if (!decoder) output.end(); });
      break;
    default: incoming.pipe(output);
  }
}
function send(req,resolve,reject) {
  const url = URL.parse(req.url);
  if (!url) throw new TypeError('Only absolute URLs are supported');
  const client = url.protocol === 'https:' ? https : url.protocol === 'http:' ? http : null;
  if (!client) throw new TypeError('Only HTTP(S) protocols are supported');
  const {signal, body} = req;
  if (signal?.aborted) {
    const error = new AbortError();
    if (isPipe(body)) body.destroy?.(error);
    throw error;
  }
  const agent = typeof req.agent === 'function' ? req.agent(url) : req.agent;
  const socket = client.request(url, {agent, method:req.method, headers:requestHeaders(req,agent)});
  let timer, output, upload, done = false;
  function detach() {
    done = true;
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
    if (upload) {
      upload.removeListener('error', fail);
      upload.removeListener('close', checkUpload);
    }
  }
  function fail(err) {
    if (done) return;
    detach();
    const reason = err instanceof AbortError || err instanceof FetchError
      ? err : new FetchError('Request failed: ' + err.message,'system',err);
    upload?.destroy?.(err instanceof AbortError ? err : undefined);
    socket.destroy();
    if (output) {
      failure.set(output, reason);
      output.destroy(reason);
    }
    else reject(reason);
  }
  function abort() { fail(new AbortError()); }
  function checkUpload() {
    if (!socket.writableEnded && !upload.readableEnded) fail(new Error('Upload closed early'));
  }
  socket.on('error',fail);
  socket.once('response', incoming => {
    if (done) return incoming.destroy();
    clearTimeout(timer);
    try {
      const status = incoming.statusCode;
      const headers = createHeadersLenient(incoming.headers);
      const next = redirect(req,url,status,headers);
      if (next) {
        detach();
        incoming.destroy();
        upload?.destroy?.();
        resolve(fetch(next));
        return;
      }
      output = new PassThrough();
      const result = new Response(output, {
        url:req.url, headers, status, statusText:incoming.statusMessage,
        size:req.size, timeout:req.timeout, counter:req.counter,
      });
      const premature = () => fail(new FetchError('Premature close','system',{code:'ERR_STREAM_PREMATURE_CLOSE'}));
      incoming.once('aborted', premature);
      incoming.on('error', err => incoming.complete ? fail(err) : premature());
      incoming.once('close', () => { if (!incoming.complete) premature(); });
      output.once('end',detach);
      output.once('close', () => {
        detach();
        if (!incoming.readableEnded) socket.destroy();
      });
      const decode = req.compress && req.method !== 'HEAD' && status !== 204 && status !== 304;
      pipeResponse(incoming,output,decode && headers.get('content-encoding'));
      resolve(result);
    } catch (error) {
      detach();
      incoming.destroy();
      socket.destroy();
      upload?.destroy?.();
      reject(error);
    }
  });
  try {
    signal?.addEventListener('abort',abort);
    if (signal?.aborted) return abort();
    if (req.timeout) timer = setTimeout(() => fail(timeoutError('request')),req.timeout);
    if (body === null || Buffer.isBuffer(body)) return socket.end(body);
    const source = isPipe(body) ? body : body.stream();
    upload = isPipe(source) ? source : Readable.fromWeb(source);
    if (upload.destroyed || failure.has(upload)) return fail(new Error('Upload unavailable'));
    upload.once('error',fail);
    upload.once('close',checkUpload);
    upload.pipe(socket);
  } catch (error) { fail(error); }
}
function fetch(input,init) {
  return new fetch.Promise((resolve,reject) => send(new Request(input,init),resolve,reject));
}
module.exports = exports = fetch;
exports.default = fetch;
exports.Promise = Promise;
exports.isRedirect = isRedirect;
exports.Request = Request;
exports.Response = Response;
exports.Headers = Headers;
exports.AbortError = AbortError;
exports.FetchError = FetchError;
