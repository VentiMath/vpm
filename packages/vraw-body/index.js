'use strict';

const { AsyncResource } = require('node:async_hooks');
const { types } = require('node:util');
const bytes = require('vbytes');
const httpError = require('vhttp-errors');
const codecs = require('viconv-lite');
const byteCount = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype), 'byteLength').get;

module.exports = getRawBody;

function getRawBody(source, options, callback) {
  if (source === undefined) throw new TypeError('argument stream is required');
  if (source === null || typeof source !== 'object' || typeof source.on !== 'function' || typeof source.removeListener !== 'function' ||
      typeof source.unpipe !== 'function' || typeof source.pause !== 'function') {
    throw new TypeError('argument stream must be a stream');
  }
  if (typeof options === 'function') {
    callback = options;
    options = null;
  }
  const settings = configure(options);
  if (callback === undefined) {
    if (typeof Promise !== 'function') throw new TypeError('argument callback is required');
    return new Promise((resolve, reject) => consume(source, settings, (error, value) => {
      if (error) reject(error);
      else resolve(value);
    }));
  }
  if (typeof callback !== 'function') throw new TypeError('argument callback must be a function');
  const context = new AsyncResource('vraw-body', { requireManualDestroy: true });
  consume(source, settings, (error, value) => {
    try { context.runInAsyncScope(callback, null, error, value); }
    finally { context.emitDestroy(); }
  });
}

function configure(input) {
  if (input === true || typeof input === 'string') input = { encoding: input };
  if (input != null && (typeof input !== 'object' || Array.isArray(input))) {
    throw new TypeError('expected options or an encoding');
  }
  let { length = null, limit = null, encoding = null } = input ?? {};
  if (typeof length === 'string' && /^[0-9]+$/.test(length)) length = Number(length);
  if (length !== null && (!Number.isSafeInteger(length) || length < 0)) {
    throw new TypeError('length must be a non-negative safe integer');
  }
  if (typeof limit === 'string') limit = bytes.parse(limit);
  if (limit !== null) {
    if (typeof limit !== 'number') throw new TypeError('expected a byte limit');
    if (!(limit >= 0)) throw new RangeError('limit must be non-negative');
    limit = limit > Number.MAX_SAFE_INTEGER ? null : Math.floor(limit);
  }
  if (encoding === true) encoding = 'utf-8';
  if (encoding !== false && encoding != null && !(typeof encoding === 'string' && encoding)) {
    throw new TypeError('expected a nonempty encoding name or a boolean');
  }
  return { length, limit, encoding };
}

// Only grow for bytes actually delivered. The first allocation can use a small
// length hint. Subsequent growth is geometric, including for one-byte writes.
function append(buffer, offset, chunk, size, length) {
  if (!buffer || buffer.length < size) {
    const hint = buffer ? Math.min(buffer.length * 2, length ?? Infinity) : Math.min(length ?? 0, 65536);
    const next = Buffer.allocUnsafe(Math.max(size, hint));
    if (offset) next.set(buffer.subarray(0, offset));
    buffer = next;
  }
  buffer.set(chunk, offset);
  return buffer;
}

function consume(source, { length, limit, encoding }, deliver) {
  let received = 0;
  let buffer;
  let decoder;
  let text = '';
  let done = false;
  let starting = true;
  let registered = 0;
  const events = ['error', 'aborted', 'close', 'end', 'data'];
  const handlers = [fail, abort, abort, end, data];

  function complete(error, value) {
    if (done) return;
    done = true;
    // A newListener hook can finish the read before on() actually installs
    // the listener. Wait for registration to unwind before removing it.
    if (starting) process.nextTick(cleanup, error, value);
    else cleanup(error, value);
  }

  function cleanup(error, value) {
    for (let i = registered - 1; i >= 0; i--) {
      try { source.removeListener(events[i], handlers[i]); } catch (failure) { error ??= failure; }
    }
    if (error) {
      try { source.unpipe(); } catch {}
      try { source.pause(); } catch {}
    }
    deliver(error, error ? undefined : value);
  }

  function fail(error) { complete(error); }
  function abort() {
    fail(httpError(400, 'request aborted', { code: 'ECONNABORTED', type: 'request.aborted', expected: length, length, received }));
  }
  function mismatch() {
    fail(httpError(400, 'request size did not match content length', { type: 'request.size.invalid', expected: length, length, received }));
  }
  function encoded() {
    fail(httpError(500, 'stream encoding should not be set', { type: 'stream.encoding.set' }));
  }
  function data(chunk) {
    if (done) return;
    if (!types.isUint8Array(chunk)) {
      if (typeof chunk === 'string') return encoded();
      return fail(httpError(500, 'stream must emit byte buffers', { type: 'stream.chunk.invalid' }));
    }
    const offset = received;
    received += byteCount.call(chunk);
    if (limit !== null && received > limit) {
      return fail(httpError(413, 'request entity too large', { type: 'entity.too.large', limit, received }));
    }
    if (length !== null && received > length) return mismatch();
    if (offset === received) return;
    try {
      if (decoder) text += decoder.write(chunk);
      else buffer = append(buffer, offset, chunk, received, length);
    } catch (error) { fail(error); }
  }
  function end() {
    if (done) return;
    if (length !== null && received !== length) return mismatch();
    let output;
    try {
      if (decoder) output = text + (decoder.end() || '');
      else if (!received) output = Buffer.alloc(0);
      else output = received === buffer.length ? buffer : Buffer.from(buffer.subarray(0, received));
    } catch (error) { return fail(error); }
    complete(null, output);
  }

  try {
    if (length !== null && limit !== null && length > limit) {
      return fail(httpError(413, 'request entity too large', { type: 'entity.too.large', expected: length, length, limit }));
    }
    if (source.readableEncoding || source._readableState?.encoding || source._readableState?.decoder) return encoded();
    if (source.aborted) return abort();
    if (source.readable === false || source.destroyed || source.readableEnded || source.closed) {
      return fail(httpError(500, 'stream is not readable', { type: 'stream.not.readable' }));
    }
    if (encoding) {
      try { decoder = codecs.getDecoder(encoding); }
      catch (error) {
        if (!/^Encoding not recognized: /.test(error.message)) throw error;
        return fail(httpError(415, 'specified encoding unsupported', { type: 'encoding.unsupported', encoding }));
      }
    }
    while (!done && registered < events.length) {
      const i = registered++;
      source.on(events[i], handlers[i]);
    }
  } catch (error) { fail(error); }
  finally { starting = false; }
}
