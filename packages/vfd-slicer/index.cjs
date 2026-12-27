"use strict";
const fs = require("node:fs");
const { Readable } = require("node:stream");
const { EventEmitter } = require("node:events");
const Pend = require("vpend");

function offset(n) {
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError("Expected a nonnegative byte offset");
  return n;
}
function request(target, start, length, position, cb) {
  if (!(target instanceof Uint8Array) || typeof cb !== "function")
    throw new TypeError("Expected a byte destination and callback");
  if (
    offset(start) + offset(length) > target.byteLength ||
    offset(position) + length > Number.MAX_SAFE_INTEGER
  )
    throw new RangeError("Invalid read range");
}

class Source extends EventEmitter {
  refCount = 0;
  closing = false;
  ref() {
    if (this.closing) throw new Error("File is closing");
    this.refCount++;
  }
  unref() {
    if (!this.refCount) throw new Error("No reference to release");
    this.refCount--;
    if (!this.refCount && this.autoClose) {
      this.closing = true;
      this.queue.wait(() => {
        fs.close(this.fd, (err) => {
          if (err) this.emit("error", err);
          else this.emit("close");
        });
      });
    }
  }
  createReadStream(options = {}) {
    return new Slice(this, options);
  }
}

class FdSlicer extends Source {
  constructor(fd, { autoClose = false } = {}) {
    super();
    this.fd = offset(fd);
    this.autoClose = autoClose;
    this.queue = new Pend();
    this.queue.max = 1;
  }
  read(target, start, length, position, callback, owner) {
    request(target, start, length, position, callback);
    if (this.closing) throw new Error("File is closing");
    this.queue.go((done) => {
      if (owner?.destroyed) {
        done();
        return;
      }
      const finish = (err, count) => {
        // Return the slot even if the user's callback throws. An unref
        // during an active read can close only after all queued I/O.
        done();
        callback(err, count, target);
      };
      try {
        fs.read(this.fd, target, start, length, position, finish);
      } catch (error) {
        process.nextTick(finish, error, 0);
      }
    });
  }
}
class BufferSlicer extends Source {
  constructor(input, { maxChunkSize = 0 } = {}) {
    super();
    if (!ArrayBuffer.isView(input)) throw new TypeError("Expected a byte view");
    this.buffer = Buffer.isBuffer(input)
      ? input
      : Buffer.from(input.buffer, input.byteOffset, input.byteLength);
    this.maxChunkSize = maxChunkSize
      ? offset(maxChunkSize)
      : Number.MAX_SAFE_INTEGER;
  }
  read(target, start, length, position, callback) {
    request(target, start, length, position, callback);
    const count =
      position >= this.buffer.length
        ? 0
        : this.buffer.copy(target, start, position, position + length);
    process.nextTick(callback, null, count, target);
  }
}
class Slice extends Readable {
  constructor(
    source,
    { start = 0, end = Infinity, highWaterMark = 65536, encoding },
  ) {
    offset(start);
    if (end !== Infinity && offset(end) < start)
      throw new RangeError("Inverted read range");
    super({ highWaterMark, encoding });
    source.ref();
    this.source = source;
    this.position = start;
    this.stop = source.buffer ? Math.min(source.buffer.length, end) : end;
  }
  _read(size) {
    const input = this.source;
    const remaining = this.stop - this.position;
    if (remaining <= 0) {
      this.push(null);
      return;
    }
    if (input.buffer) {
      // A partial encoded character can produce no readable output.
      // Keep feeding the decoder until it has data or applies backpressure.
      while (!this.destroyed && this.position < this.stop) {
        const from = this.position;
        this.position = Math.min(this.stop, from + input.maxChunkSize);
        if (!this.push(input.buffer.subarray(from, this.position))) return;
      }
      if (!this.destroyed) this.push(null);
      return;
    }
    const length = Math.min(remaining, Math.max(1, size), 1024 * 1024);
    const block = Buffer.allocUnsafe(length);
    input.read(
      block,
      0,
      length,
      this.position,
      (error, used) => {
        if (this.destroyed) return;
        if (error) {
          this.destroy(error);
          return;
        }
        if (!used) {
          this.push(null);
          return;
        }
        this.position += used;
        this.push(used === length ? block : block.subarray(0, used));
      },
      this,
    );
  }
  _destroy(error, done) {
    this.source.unref();
    done(error);
  }
}
function createFromBuffer(buffer, options) {
  return new BufferSlicer(buffer, options);
}
function createFromFd(fd, options) {
  return new FdSlicer(fd, options);
}
module.exports = { createFromFd, createFromBuffer, FdSlicer, BufferSlicer };
