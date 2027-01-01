'use strict';

const {Readable} = require('node:stream');
const {mergeHeaders, multipart, prepare} = require('./prepare');
const {GaxiosInterceptorManager: Hooks} = require('./interceptor');
const {GaxiosError, snapshotOptions} = require('./common');
const {abortReason, expired, remaining, getRetryConfig} = require('./retry');
const {defaultFetch, normalizeResponse} = require('./transport');

// One attempt owns a deadline. A successful stream assumes ownership until EOF.
class Attempt {
  constructor(request) {
    const {signal, retryConfig} = request;
    if (signal?.aborted) throw abortReason(signal);
    const left = remaining(retryConfig);
    if (left <= 0) throw expired();
    const timeout = left > 2147483647 ? request.timeout || 0 : Math.min(request.timeout || Infinity, Math.ceil(left));
    const controller = new AbortController();
    this.options = {...request, timeout, signal:controller.signal};
    this.caller = signal;
    if (signal) {
      this.cancel = () => controller.abort(abortReason(signal));
      signal.addEventListener('abort', this.cancel, {once:true});
    }
    if (timeout) {
      this.timer = setTimeout(() => controller.abort(new DOMException('The operation timed out','TimeoutError')), timeout);
      this.timer.unref?.();
    }
  }
  close() {
    clearTimeout(this.timer);
    this.caller?.removeEventListener('abort', this.cancel);
  }
  handOff(stream) {
    if (stream?.once) {
      const events = ['error', 'end', 'close'];
      const release = () => {
        for (const name of events) stream.removeListener(name, release);
        this.close();
      };
      if (stream.destroyed || stream.readableEnded) this.close();
      else for (const name of events) stream.once(name, release);
      return stream;
    }
    if (!stream?.getReader) { this.close(); return stream; }
    const reader = stream.getReader();
    const finish = () => { this.close(); reader.releaseLock(); };
    const {signal} = this.options;
    return new ReadableStream({
      async pull(sink) {
        try {
          const part = await reader.read();
          signal.throwIfAborted();
          if (!part.done) { sink.enqueue(part.value); return; }
          sink.close();
        } catch (error) { sink.error(error); }
        finish();
      },
      async cancel(reason) { try { await reader.cancel(reason); } finally { finish(); } },
    });
  }
}

async function read(response, format, web) {
  if (response.status === 204) return '';
  switch (format) {
    case 'stream': return web ? response.body : response.body ? Readable.fromWeb(response.body) : Readable.from([]);
    case 'arraybuffer': return response.arrayBuffer();
    case 'blob': return response.blob();
    case 'text': return response.text();
  }
  const type = response.headers.get('content-type')?.toLowerCase();
  if (format === 'json' || type?.includes('application/json')) {
    const text = await response.text();
    try { return JSON.parse(text); } catch { return text; }
  }
  return type && !type.startsWith('text/') ? response.blob() : response.text();
}

async function failedResponse(options, response) {
  if (options.responseType === 'stream') {
    try {
      const source = response.data?.getReader ? Readable.fromWeb(response.data) : response.data;
      const {Response} = require('vnode-fetch');
      response.data = await new Response(source, {size:options.size, timeout:options.timeout}).text();
    } catch (cause) {
      return new GaxiosError('Unable to read error response', options, response, cause);
    }
  }
  const fallback = 'Request failed with status code ' + response.status;
  const cause = GaxiosError.extractAPIErrorFromResponse(response, fallback);
  return new GaxiosError(cause.message, options, response, cause);
}

class Gaxios {
  constructor(options) {
    this.agentCache = new Map();
    this.defaults = snapshotOptions(options);
    this.interceptors = {request:new Hooks(), response:new Hooks()};
  }
  destroy() {
    for (const pool of this.agentCache.values()) pool.destroy();
    this.agentCache.clear();
  }
  static mergeHeaders = mergeHeaders;
  getMultipartRequest(parts, boundary) { return multipart(parts, boundary); }

  async fetch(input, init = {}) {
    if (typeof input === 'string' || input instanceof URL) return this.request({...init, url:input});
    let source = input;
    if (input instanceof Request) {
      if (input.bodyUsed) throw new TypeError('Request body has already been consumed');
      const {method, body, signal, cache, credentials, integrity, keepalive, mode, redirect, referrer, referrerPolicy} = input;
      source = {method, body, signal, cache, credentials, integrity, keepalive, mode, redirect, referrer, referrerPolicy};
    }
    const headers = mergeHeaders(undefined, input.headers, init.headers);
    return this.request({...source, ...init, headers, url:input instanceof Request ? input.url : init.url ?? input.url});
  }
  request(options = {}) {
    if (options instanceof Request) return this.fetch(options);
    const chain = this.interceptors.request.apply(prepare(this, options));
    return this.interceptors.response.apply(chain.then(request => this._request(request)));
  }
  async _defaultAdapter(options) {
    const {data: ignored, ...init} = options;
    const fetch = options.fetchImplementation || defaultFetch;
    const raw = await fetch(options.url, init);
    const response = await normalizeResponse(raw, options);
    response.data = await read(response, options.responseType, options.fetchImplementation && raw.body?.getReader);
    response.config = options;
    return response;
  }
  async _request(request) {
    const {signal, errorRedactor} = request;
    while (true) {
      let attempt;
      try {
        attempt = new Attempt(request);
        const opts = attempt.options;
        const response = opts.adapter
          ? await opts.adapter(opts, this._defaultAdapter.bind(this))
          : await this._defaultAdapter(opts);
        opts.signal.throwIfAborted();
        if (!opts.validateStatus(response.status)) throw await failedResponse(opts, response);
        if (opts.responseType === 'stream') response.data = attempt.handOff(response.data);
        else attempt.close();
        return response;
      } catch (cause) {
        attempt?.close();
        const config = attempt?.options ?? request;
        let failure = cause instanceof GaxiosError ? cause :
          new GaxiosError(cause?.message || 'Unexpected Gaxios Error', config, undefined, cause);
        if (signal?.aborted) failure.code = 'AbortError';
        else if (config.signal?.reason?.name === 'TimeoutError') {
          failure.code = 'TimeoutError';
          failure.message = 'The operation timed out';
        }
        try {
          const decision = await getRetryConfig(failure, signal);
          if (decision.shouldRetry) {
            request = {...decision.config, signal};
            continue;
          }
        } catch (err) {
          failure = new GaxiosError(err.message, request, undefined, err);
        }
        if (errorRedactor) errorRedactor(failure);
        throw failure;
      }
    }
  }
}

exports.Gaxios = Gaxios;
