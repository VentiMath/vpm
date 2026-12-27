"use strict";
const { Transform } = require("node:stream");

function forward(chunk, _encoding, done) {
  done(null, chunk);
}

function handler(fn, final) {
  if (fn == null) return final ? undefined : forward;
  if (typeof fn !== "function")
    throw new TypeError("Expected a stream handler");
  const kind = Object.prototype.toString.call(fn);
  if (
    kind === "[object AsyncGeneratorFunction]" ||
    kind === "[object GeneratorFunction]"
  )
    throw new TypeError("Generator transforms are not supported");
  if (kind !== "[object AsyncFunction]") return fn;
  // Native Transform expects completion by callback even for async handlers.
  return final
    ? function (done) {
        fn.call(this).then((value) => done(null, value), done);
      }
    : function (chunk, encoding, done) {
        fn.call(this, chunk, encoding).then((value) => done(null, value), done);
      };
}

function settings(opts, fn, flush) {
  if (typeof opts === "function")
    return [{}, handler(opts, false), handler(fn, true)];
  return [opts ?? {}, handler(fn, false), handler(flush, true)];
}

function create(options, transform, flush) {
  // Node 24 raised its byte watermark. Preserve the wrapper's 16 KiB
  // default on each side without overriding a caller's separate limits.
  const opts = { ...options, transform, flush };
  if (opts.highWaterMark == null && !opts.objectMode) {
    if (!opts.writableObjectMode) opts.writableHighWaterMark ??= 16384;
    if (!opts.readableObjectMode) opts.readableHighWaterMark ??= 16384;
  }
  if (opts.objectMode || opts.writableObjectMode) {
    // Node leaves object chunks unencoded. Both caller baselines provide
    // the stream's default encoding as the callback's second argument.
    opts.transform = function (chunk, encoding, done) {
      transform.call(
        this,
        chunk,
        encoding ?? options.defaultEncoding ?? "utf8",
        done,
      );
    };
  }
  return new Transform(opts);
}
function transform(opts, fn, flush) {
  const [options, write, end] = settings(opts, fn, flush);
  return create(options, write, end);
}
function objectTransform(opts, fn, flush) {
  const [options, write, end] = settings(opts, fn, flush);
  return create({ objectMode: true, ...options }, write, end);
}
function transformer(opts, fn, flush) {
  const [defaults, write, end] = settings(opts, fn, flush);
  return function Instance(overrides) {
    const options = { ...defaults, ...overrides };
    const stream = create(options, write, end);
    stream.options = options;
    return stream;
  };
}
module.exports = Object.assign(transform, {
  default: transform,
  transform,
  objectTransform,
  transformer,
  obj: objectTransform,
  ctor: transformer,
});
