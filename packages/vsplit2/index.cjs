"use strict";
const { Transform } = require("node:stream");
const { StringDecoder } = require("node:string_decoder");

class Lines extends Transform {
  constructor(separator, map, options) {
    const { maxLength = Infinity, skipOverflow = false, ...streams } = options;
    if (
      maxLength !== Infinity &&
      (!Number.isSafeInteger(maxLength) || maxLength < 0)
    )
      throw new RangeError("Expected a nonnegative line length");
    if (separator instanceof RegExp && !separator.flags) {
      if (separator.source === "\\r?\\n") separator = undefined;
      else if (separator.source === "\\n") separator = "\n";
    }
    if (
      separator !== undefined &&
      (typeof separator !== "string" || separator.length !== 1)
    )
      throw new TypeError(
        "Expected a single-character separator or LF/CRLF matcher",
      );
    super({
      ...streams,
      decodeStrings: true,
      readableObjectMode: true,
      writableObjectMode: false,
    });
    this.decodeText = new StringDecoder("utf8");
    this.separator = separator ?? "\n";
    this.crlf = separator === undefined;
    this.mapLine = map;
    this.limit = maxLength;
    this.skip = skipOverflow;
    this.tail = "";
    this.dropping = false;
    this.pausedInput = null;
  }

  deliver(value) {
    if (this.mapLine) value = this.mapLine(value);
    if (value === undefined) return true;
    if (value === null) throw new TypeError("Use undefined to skip a line");
    return this.push(value);
  }

  _transform(chunk, _encoding, done) {
    this.scan(this.decodeText.write(chunk), 0, done);
  }

  scan(text, start, done) {
    try {
      while (start < text.length) {
        const end = text.indexOf(this.separator, start);
        if (end < 0) {
          if (!this.dropping) {
            // A trailing CR might be part of the next separator. Charge it
            // only if we later discover that it belongs to the payload.
            const allowance = this.crlf && text.endsWith("\r") ? 1 : 0;
            if (
              this.tail.length + text.length - start >
              this.limit + allowance
            ) {
              if (!this.skip) throw new RangeError("maximum buffer reached");
              this.dropping = true;
              this.tail = "";
            } else this.tail += text.slice(start);
          }
          break;
        }
        if (this.dropping) {
          this.dropping = false;
          start = end + 1;
          continue;
        }
        const carry = this.tail;
        this.tail = "";
        const strip =
          this.crlf &&
          (end === start
            ? carry.endsWith("\r")
            : text.charCodeAt(end - 1) === 13);
        const size = carry.length + end - start - (strip ? 1 : 0);
        if (size > this.limit) {
          if (!this.skip) throw new RangeError("maximum buffer reached");
          start = end + 1;
          continue;
        }
        const line =
          strip && start === end
            ? carry.slice(0, -1)
            : carry + text.slice(start, strip ? end - 1 : end);
        start = end + 1;
        const available = this.deliver(line);
        if (this.destroyed) break;
        if (!available && start < text.length) {
          // A single process write may contain thousands of records. Resume
          // at this offset only when the consumer has room for another.
          this.pausedInput = { text, start, done };
          return;
        }
      }
    } catch (error) {
      done(error);
      return;
    }
    done();
  }
  _read(size) {
    const paused = this.pausedInput;
    if (!paused) return super._read(size);
    this.pausedInput = null;
    this.scan(paused.text, paused.start, paused.done);
  }

  _flush(done) {
    try {
      const last = this.tail + this.decodeText.end();
      this.tail = "";
      if (!this.dropping && last) {
        if (last.length <= this.limit) this.deliver(last);
        else if (!this.skip) throw new RangeError("maximum buffer reached");
      }
    } catch (error) {
      done(error);
      return;
    }
    done();
  }
  _destroy(error, done) {
    const pending = this.pausedInput;
    this.pausedInput = null;
    this.tail = "";
    // A successful transform callback can be deferred until the next
    // read. A destroyed stream will never resume that read.
    if (pending)
      pending.done(
        error ??
          Object.assign(
            new Error("Stream destroyed before all lines were read"),
            { code: "ERR_STREAM_DESTROYED" },
          ),
      );
    done(error);
  }
}
function split(separator, mapper, options) {
  if (typeof separator === "function") {
    options = mapper;
    mapper = separator;
    separator = undefined;
  } else if (
    separator &&
    typeof separator === "object" &&
    !(separator instanceof RegExp)
  ) {
    options = separator;
    separator = undefined;
  } else if (mapper && typeof mapper === "object") {
    options = mapper;
    mapper = undefined;
  }
  if (mapper != null && typeof mapper !== "function")
    throw new TypeError("Expected a line mapper");
  return new Lines(separator, mapper, options ?? {});
}
module.exports = split;
