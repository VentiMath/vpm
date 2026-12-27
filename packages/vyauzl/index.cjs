"use strict";
const fs = require("node:fs");
const { promisify } = require("node:util");
const { EventEmitter } = require("node:events");
const { Transform, pipeline } = require("node:stream");
const { createInflateRaw } = require("node:zlib");
const slicer = require("vfd-slicer");
const { unsigned } = require("vbuffer-crc32");
const {
  Entry,
  record,
  locate,
  validateFileName,
  parseExtraFields,
} = require("./directory.cjs");
const acquire = promisify(fs.open),
  inspect = promisify(fs.fstat),
  release = promisify(fs.close);

class ArchiveSource {
  constructor(reader, size) {
    this.reader = reader;
    this.size = size;
    this.at = 0;
    this.data = reader.buffer ?? Buffer.alloc(0);
  }
  // A window includes at least the requested range. Successive central
  // records and nearby headers can reuse it without reopening the file.
  window(start, size, until = start + size) {
    if (start < 0 || size > this.size - start)
      throw new Error("ZIP read outside file");
    const delta = start - this.at;
    if (delta >= 0 && size <= this.data.length - delta)
      return this.data.subarray(delta);
    const available = Math.min(until - start, 65536);
    const target = Buffer.allocUnsafe(Math.max(size, available));
    return new Promise((resolve, reject) => {
      let used = 0;
      const fill = () =>
        this.reader.read(
          target,
          used,
          target.length - used,
          start + used,
          (err, n) => {
            if (err) return reject(err);
            if (!n) return reject(new Error("Unexpected end of ZIP file"));
            used += n;
            if (used < target.length) return fill();
            this.at = start;
            this.data = target;
            resolve(target);
          },
        );
      fill();
    });
  }
}

function verify(entry) {
  let left = entry.uncompressedSize,
    sum = 0;
  return new Transform({
    transform(chunk, encoding, done) {
      left -= chunk.length;
      if (left < 0) return done(new Error("ZIP entry exceeds declared size"));
      sum = unsigned(chunk, sum);
      done(null, chunk);
    },
    flush(done) {
      if (left !== 0) return done(new Error("Truncated ZIP entry"));
      if (sum !== entry.crc32)
        return done(new Error("ZIP entry CRC32 mismatch"));
      done();
    },
  });
}
function checkBound(n, max) {
  if (!Number.isSafeInteger(n) || n < 0 || n > max)
    throw new RangeError("Invalid ZIP entry range");
}
function callbackResult(result, cb) {
  if (typeof cb !== "function") throw new TypeError("A callback is required");
  result.then(
    (value) => cb(null, value),
    (err) => cb(err),
  );
}
class ZipFile extends EventEmitter {
  #source;
  #cursor;
  #limit;
  #directory;
  #busy = false;
  #ended = false;
  #entries = new WeakMap();
  constructor(source, directory, options) {
    super();
    this.#source = source;
    this.#cursor = this.#directory = directory.offset;
    this.#limit = directory.end;
    this.entryCount = directory.count;
    this.comment = directory.comment;
    this.entriesRead = 0;
    this.isOpen = true;
    this.autoClose = options.autoClose;
    this.lazyEntries = options.lazyEntries;
    this.decodeStrings = options.decodeStrings !== false;
    this.strictFileNames = !!options.strictFileNames;
    source.reader.once("close", () => this.emit("close"));
    source.reader.on("error", (err) => this.emit("error", err));
  }
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.#source.reader.unref();
  }
  async #next() {
    if (!this.isOpen || this.#ended) return null;
    if (this.#busy) throw new Error("ZIP entry read already in progress");
    if (this.entriesRead === this.entryCount) {
      this.#ended = true;
      if (this.autoClose) this.close();
      return null;
    }
    this.#busy = true;
    try {
      const { entry, next } = await record(
        this.#source,
        this.#cursor,
        this.#limit,
        this,
      );
      if (!this.isOpen) return null;
      const at = entry.relativeOffsetOfLocalHeader;
      if (
        at > this.#directory - 30 ||
        entry.compressedSize > this.#directory - 30 - at
      )
        throw new Error("ZIP entry outside data area");
      this.#cursor = next;
      this.entriesRead++;
      this.#entries.set(entry, {
        at,
        method: entry.compressionMethod,
        flags: entry.generalPurposeBitFlag,
        crc32: entry.crc32,
        compressedSize: entry.compressedSize,
        uncompressedSize: entry.uncompressedSize,
      });
      return entry;
    } catch (error) {
      if (this.autoClose) this.close();
      throw error;
    } finally {
      this.#busy = false;
    }
  }
  readEntry() {
    if (!this.isOpen || this.#ended) return;
    this.#next().then(
      (entry) => {
        if (!entry) {
          if (this.#ended) this.emit("end");
          return;
        }
        this.emit("entry", entry);
        if (!this.lazyEntries && this.isOpen) {
          if (this.entriesRead % 128 === 0)
            setImmediate(() => this.readEntry());
          else this.readEntry();
        }
      },
      (error) => this.emit("error", error),
    );
  }
  async *eachEntry() {
    if (!this.lazyEntries) throw new Error("eachEntry requires lazyEntries");
    try {
      while (this.isOpen && !this.#ended) {
        const entry = await this.#next();
        if (!entry) return;
        yield entry;
      }
    } finally {
      if (this.autoClose) this.close();
    }
  }
  openReadStream(entry, options, cb) {
    if (typeof options === "function") {
      cb = options;
      options = null;
    }
    callbackResult(this.openReadStreamPromise(entry, options), cb);
  }
  async openReadStreamPromise(entry, options) {
    const info = this.#entries.get(entry);
    if (!this.isOpen) throw new Error("ZIP file is closed");
    if (!info) throw new Error("Unknown ZIP entry");
    const { at, method, compressedSize } = info;
    const {
      start = 0,
      end = compressedSize,
      decodeFileData,
      decompress,
    } = options ?? {};
    const raw = decodeFileData === false || decompress === false;
    if (info.flags & 1) throw new Error("Encrypted entries are unsupported");
    if (!raw && method !== 0 && method !== 8)
      throw new Error("Unsupported ZIP compression method");
    checkBound(end, compressedSize);
    checkBound(start, end);
    const entire = start === 0 && end === compressedSize;
    if (!entire && method !== 0 && !raw)
      throw new Error("Use raw bytes for a compressed range");
    const source = this.#source;
    // Keep the descriptor alive between the asynchronous local header
    // read and the payload stream acquiring its own reference.
    source.reader.ref();
    try {
      const header = await source.window(at, 30);
      if (
        header.readUInt32LE() !== 0x04034b50 ||
        header.readUInt16LE(8) !== method ||
        (header.readUInt16LE(6) ^ info.flags) & 1
      )
        throw new Error("Invalid ZIP local header");
      const base = at + 30 + header.readUInt16LE(26) + header.readUInt16LE(28);
      if (compressedSize > this.#directory - base)
        throw new Error("ZIP payload outside data area");
      const input = source.reader.createReadStream({
        start: base + start,
        end: base + end,
      });
      if (raw || !entire) return input;
      const output = verify(info);
      // Match the file read window for larger payloads to keep checksum
      // and stream handoffs bounded without buffering the full entry.
      const stages = [input];
      if (method === 8) {
        const chunkSize = Math.min(
          65536,
          Math.max(16384, info.uncompressedSize),
        );
        stages.push(createInflateRaw({ chunkSize }));
      }
      stages.push(output);
      pipeline(...stages, (error) => {
        if (
          error &&
          error.code !== "ERR_STREAM_PREMATURE_CLOSE" &&
          this.listenerCount("error")
        ) {
          if (this.autoClose) this.close();
          this.emit("error", error);
        }
      });
      return output;
    } finally {
      source.reader.unref();
    }
  }
}

async function create(input, kind, options) {
  const settings = {
    ...options,
    autoClose:
      kind === "buffer" ? false : (options?.autoClose ?? kind === "path"),
    lazyEntries: !!options?.lazyEntries,
  };
  let reader, size;
  if (kind === "buffer") {
    reader = slicer.createFromBuffer(input, { maxChunkSize: 65536 });
    size = reader.buffer.length;
  } else {
    const fd = kind === "path" ? await acquire(input, "r") : input;
    try {
      size = (await inspect(fd)).size;
      if (!Number.isSafeInteger(size))
        throw new Error("Unsupported ZIP file length");
      reader = slicer.createFromFd(fd, { autoClose: true });
    } catch (error) {
      if (kind === "path") await release(fd);
      throw error;
    }
  }
  reader.ref();
  const source = new ArchiveSource(reader, size);
  try {
    const directory = await locate(source, settings.decodeStrings !== false);
    return new ZipFile(source, directory, settings);
  } catch (error) {
    // Failure to open does not transfer ownership of a caller's fd.
    if (kind === "fd") reader.autoClose = false;
    reader.once("error", () => {});
    reader.unref();
    throw error;
  }
}
function openers(kind) {
  function callback(input, opts, cb) {
    if (typeof opts === "function") {
      cb = opts;
      opts = null;
    }
    if (typeof cb !== "function") throw new TypeError("A callback is required");
    create(input, kind, opts).then(
      (zip) => {
        cb(null, zip);
        if (!zip.lazyEntries) zip.readEntry();
      },
      (error) => cb(error),
    );
  }
  function promise(input, opts) {
    return create(input, kind, { ...opts, lazyEntries: true });
  }
  return [callback, promise];
}
const [open, openPromise] = openers("path"),
  [fromFd, fromFdPromise] = openers("fd"),
  [fromBuffer, fromBufferPromise] = openers("buffer");
module.exports = {
  open,
  openPromise,
  fromBuffer,
  fromBufferPromise,
  fromFd,
  fromFdPromise,
  ZipFile,
  Entry,
  validateFileName,
  parseExtraFields,
};
