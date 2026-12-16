'use strict';

const zlib = require('node:zlib');
const getBytes = require('vraw-body');
const onFinished = require('von-finished');
const codecs = require('viconv-lite');
const { hasBody } = require('vtype-is/legacy');
const { parse: mediaType } = require('vcontent-type');
const httpError = require('vhttp-errors');
const debug = require('vdebug');
const { bodyError, normalizeOptions } = require('./utils');

const decompress = new Map([
  ['gzip', zlib.createGunzip],
  ['deflate', zlib.createInflate],
  ['br', zlib.createBrotliDecompress],
  ['zstd', zlib.createZstdDecompress],
]);

function compression(header, allowed) {
  if (header === undefined || header === '') return null;
  const encoding = typeof header === 'string' ? header.toLowerCase() : '';
  if (encoding === 'identity') return null;
  const open = allowed && decompress.get(encoding);
  if (open) return open;
  const message = allowed ? 'unsupported content encoding "' + encoding + '"' : 'content encoding unsupported';
  throw httpError(415, message, { type: 'encoding.unsupported', encoding });
}

function charset(header, settings, accepts) {
  const label = header && mediaType(header).parameters.charset;
  if (!label) return settings.defaultCharset;
  const charset = label.toLowerCase();
  if ((!accepts || accepts(charset)) && codecs.encodingExists(charset)) return charset;
  throw httpError(415, 'unsupported charset "' + charset.toUpperCase() + '"', { type: 'charset.unsupported', charset });
}

// A decoder owns the inflated stream only. Never let a failed decompression
// destroy the client's socket before the application can send its response.
function inflate(request, decoder, options, done) {
  let finished = false;
  function settle(error, value) {
    if (finished) return;
    finished = true;
    request.removeListener('aborted', aborted);
    request.removeListener('error', failed);
    request.removeListener('close', closed);
    request.unpipe(decoder);
    decoder.destroy();
    done(error, value);
  }
  function failed(error) { decoder.destroy(error); }
  function aborted() {
    failed(httpError(400, 'request aborted', { type: 'request.aborted', code: 'ECONNABORTED' }));
  }
  function closed() {
    if (!request.complete && !request.readableEnded) aborted();
  }
  try {
    // A pipe can throw after data has already reached zlib. Absorb any late
    // decoder error after the reader has completed and removed its handlers.
    decoder.on('error', ignore);
    getBytes(decoder, options, settle);
    request.on('error', failed);
    request.on('aborted', aborted);
    request.on('close', closed);
    if (request.aborted || request.destroyed) aborted();
    else request.pipe(decoder);
  } catch (error) {
    if (finished) throw error;
    settle(error);
  }
}

function ignore() {}
function identity(value) { return value; }

function rejectRead(req, next, error) {
  const failure = bodyError(400, error);
  if (req.aborted || req.destroyed || onFinished.isFinished(req)) return next(failure);
  onFinished(req, () => next(failure));
  req.resume();
}

module.exports = function middleware(kind, mime, input, parse = identity, accepts) {
  const settings = normalizeOptions(input, mime);
  if (accepts && !accepts(settings.defaultCharset)) {
    throw new TypeError(kind === 'json' ? 'JSON defaultCharset must be a UTF charset' :
      'option defaultCharset must be either utf-8 or iso-8859-1');
  }
  const log = debug('body-parser:' + kind);
  const { shouldParse, verify, limit } = settings;

  function handle(req, res, next) {
    if (onFinished.isFinished(req)) return next();
    if (!('body' in req)) req.body = undefined;
    let selected;
    let encoding;
    let open;
    try {
      selected = hasBody(req) && shouldParse(req);
      if (selected) {
        encoding = kind === 'raw' ? null : charset(req.headers['content-type'], settings, accepts);
        open = compression(req.headers['content-encoding'], settings.inflate);
      }
    } catch (error) { return next(bodyError(400, error)); }
    if (!selected) {
      log('skip parsing');
      return next();
    }

    // Wire length describes compressed bytes. A parser's limit always applies
    // to the bytes passed to verify, before decoding to a JavaScript string.
    const options = { encoding: verify ? null : encoding, limit };
    let completed = false;
    function received(error, body) {
      if (completed) return;
      completed = true;
      if (error) return rejectRead(req, next, error);
      if (open) req.resume();
      if (verify) {
        try { verify(req, res, body, encoding); }
        catch (cause) { return next(bodyError(403, cause, { type: 'entity.verify.failed', body })); }
      }
      try {
        if (verify && encoding) body = codecs.decode(body, encoding);
        req.body = parse(body, encoding);
      } catch (cause) { return next(bodyError(400, cause, { type: 'entity.parse.failed', body })); }
      next();
    }

    log('read body');
    try {
      if (open) inflate(req, open(), options, received);
      else {
        options.length = req.headers['content-length'];
        getBytes(req, options, received);
      }
    } catch (error) {
      if (completed) throw error;
      received(error);
    }
  }
  Object.defineProperty(handle, 'name', { value: kind + 'Parser', configurable: true });
  return handle;
};
