"use strict";
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const encoder = new TextEncoder();
function checkDepth(n) {
  if (n > 100) throw new RangeError("Protobuf nesting limit exceeded");
}
class Input {
  constructor(bytes) {
    this.bytes = bytes;
    this.pos = 0;
  }
  get more() {
    return this.pos < this.bytes.length;
  }
  take(n) {
    const start = this.pos;
    if (n > this.bytes.length - start)
      throw new RangeError("Truncated protobuf field");
    this.pos += n;
    return this.bytes.subarray(start, this.pos);
  }
  uint(extended = false) {
    let value = 0;
    for (let shift = 0; shift < 70; shift += 7) {
      const octet = this.bytes[this.pos++];
      if (octet === undefined) throw new RangeError("Truncated varint");
      if (
        (!extended && shift === 28 && octet > 15) ||
        (shift === 63 && octet > 1)
      )
        throw new RangeError("Overflowing varint");
      if (shift < 32) value |= (octet & 127) << shift;
      if (octet < 128) return value >>> 0;
    }
    throw new RangeError("Invalid varint");
  }
  tag() {
    const t = this.uint();
    if (t < 8 || (t & 7) > 5) throw new RangeError("Invalid field tag");
    return t;
  }
  block() {
    return this.take(this.uint());
  }
  text() {
    return decoder.decode(this.block());
  }
  skip(tag, depth = 0) {
    checkDepth(depth);
    switch (tag & 7) {
      case 0:
        this.uint(true);
        return;
      case 1:
        this.take(8);
        return;
      case 2:
        this.block();
        return;
      case 3:
        while (this.more) {
          const nested = this.tag();
          if ((nested & 7) === 4) {
            if (nested >>> 3 === tag >>> 3) return;
            break;
          }
          this.skip(nested, depth + 1);
        }
        throw new RangeError("Unclosed group");
      case 5:
        this.take(4);
        return;
      default:
        throw new RangeError("Unexpected end group");
    }
  }
}
// A length prefix usually fits one byte. Reserve that byte and expand it only
// if the finished payload needs more, keeping all nested writes in one buffer.
class Output {
  constructor() {
    this.pos = 0;
    this.buf = new Uint8Array(128);
  }
  room(n) {
    if (this.pos + n <= this.buf.length) return;
    const bigger = new Uint8Array(Math.max(this.pos + n, this.buf.length * 2));
    bigger.set(this.buf);
    this.buf = bigger;
  }
  uint(n) {
    this.room(5);
    while (n > 127) {
      this.buf[this.pos++] = 128 | (n & 127);
      n >>>= 7;
    }
    this.buf[this.pos++] = n;
  }
  append(bytes) {
    this.room(bytes.length);
    this.buf.set(bytes, this.pos);
    this.pos += bytes.length;
  }
  begin() {
    this.room(1);
    return this.pos++;
  }
  end(at) {
    const len = this.pos - at - 1;
    if (len < 128) {
      this.buf[at] = len;
      return;
    }
    const extra = Math.floor((31 - Math.clz32(len)) / 7);
    this.room(extra);
    this.buf.copyWithin(at + 1 + extra, at + 1, this.pos);
    const end = this.pos + extra;
    this.pos = at;
    this.uint(len);
    this.pos = end;
  }
  text(s) {
    if (typeof s !== "string") throw new TypeError("Expected a string");
    const start = this.begin();
    this.room(s.length * 3);
    this.pos += encoder.encodeInto(s, this.buf.subarray(this.pos)).written;
    this.end(start);
  }
}
module.exports = { Input, Output, checkDepth };
