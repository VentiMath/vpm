"use strict";
const { Writable } = require("node:stream");
const { constants } = require("node:buffer");

function count(value, limit, label) {
  if (!Number.isSafeInteger(value) || value < 0 || value > limit)
    throw new RangeError("Invalid " + label);
  return value;
}

class WritableStreamBuffer extends Writable {
  #storage;
  #start = 0;
  #end = 0;
  #increment = 16;
  constructor(options) {
    // Ionic creates stdout, stderr and combined buffers before it knows
    // which channels will receive data. Empty channels need no storage.
    if (options === undefined) {
      super();
      return;
    }
    const { allocSize = 32, growSize = 16, ...stream } = options;
    if (stream.objectMode)
      throw new TypeError("Output capture requires a byte stream");
    super(stream);
    this.#increment = count(growSize, constants.MAX_LENGTH, "growSize");
    this.#storage = Buffer.alloc(
      count(allocSize, constants.MAX_LENGTH, "allocSize"),
    );
  }
  get size() {
    return this.#end - this.#start;
  }
  #reserve(extra) {
    const live = this.size,
      old = this.#storage,
      required = live + extra;
    count(required, constants.MAX_LENGTH, "capture length");
    if (required <= old.length && this.#start >= old.length / 2) {
      old.copyWithin(0, this.#start, this.#end);
    } else {
      // Geometric growth amortizes writes. With a sliding window, compact
      // only after a substantial prefix has been drained.
      const capacity = Math.min(
        constants.MAX_LENGTH,
        Math.max(required, old.length * 2, old.length + this.#increment),
      );
      const next = Buffer.alloc(capacity);
      next.set(old.subarray(this.#start, this.#end));
      this.#storage = next;
    }
    this.#start = 0;
    this.#end = live;
  }
  _write(chunk, encoding, done) {
    try {
      if (!this.#storage) {
        this.#storage =
          typeof chunk === "string"
            ? Buffer.from(chunk, encoding)
            : Buffer.from(chunk);
        this.#end = this.#storage.length;
      } else {
        const data =
          typeof chunk === "string" ? Buffer.from(chunk, encoding) : chunk;
        if (data.length > this.#storage.length - this.#end)
          this.#reserve(data.length);
        this.#storage.set(data, this.#end);
        this.#end += data.length;
      }
    } catch (error) {
      done(error);
      return;
    }
    done();
  }
  consume(bytes = this.size) {
    count(bytes, this.size, "consume byte count");
    if (bytes === 0) return Buffer.alloc(0);
    const limit = this.#start + bytes;
    // Detach a full allocation when possible. A partial result owns its
    // bytes so later writes or compaction cannot change it.
    if (!this.#start && limit === this.#storage.length) {
      const full = this.#storage;
      this.#storage = undefined;
      this.#end = 0;
      return full;
    }
    const value = Buffer.from(this.#storage.subarray(this.#start, limit));
    this.#start = limit;
    if (limit === this.#end) {
      this.#start = this.#end = 0;
      if (this.#storage.length > 65536) this.#storage = undefined;
    }
    return value;
  }
}
module.exports = { WritableStreamBuffer };
