"use strict";

// Realtime Database requires a synchronous SHA-1 content checksum in
// browsers. The streaming interface consumes bytes, including binary strings.
const rotate = (x, n) => (x << n) | (x >>> (32 - n));
const constant = [0x5a827999, 0x6ed9eba1, 0x8f1bbcdc, 0xca62c1d6];
class Sha1 {
  blockSize = 64;
  #bytes = new Uint8Array(64);
  #view = new DataView(this.#bytes.buffer);
  #state = new Uint32Array(5);
  #schedule = new Uint32Array(80);
  #length = 0;
  constructor() {
    this.reset();
  }
  reset() {
    this.#length = 0;
    this.#state.set([
      0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0,
    ]);
  }
  #block() {
    const words = this.#schedule;
    for (let i = 0; i < 16; i++) words[i] = this.#view.getUint32(i * 4);
    for (let i = 16; i < 80; i++)
      words[i] = rotate(
        words[i - 3] ^ words[i - 8] ^ words[i - 14] ^ words[i - 16],
        1,
      );
    const state = this.#state;
    let a = state[0],
      b = state[1],
      c = state[2],
      d = state[3],
      e = state[4];
    for (let i = 0; i < 80; i++) {
      const f =
        i < 20
          ? (b & c) | (~b & d)
          : i >= 40 && i < 60
            ? (b & c) | (b & d) | (c & d)
            : b ^ c ^ d;
      const sum =
        (rotate(a, 5) + f + e + words[i] + constant[Math.floor(i / 20)]) | 0;
      e = d;
      d = c;
      c = rotate(b, 30);
      b = a;
      a = sum;
    }
    state[0] += a;
    state[1] += b;
    state[2] += c;
    state[3] += d;
    state[4] += e;
  }
  update(bytes = [], length = bytes.length) {
    if (!Number.isSafeInteger(length) || length < 0 || length > bytes.length)
      throw new RangeError("Invalid byte count");
    let offset = this.#length & 63;
    this.#length += length;
    const target = this.#bytes;
    for (let i = 0; i < length; i++) {
      target[offset++] =
        typeof bytes === "string" ? bytes.charCodeAt(i) : bytes[i];
      if (offset === 64) {
        this.#block();
        offset = 0;
      }
    }
  }
  digest() {
    const size = this.#length % 64;
    this.#bytes[size] = 128;
    this.#bytes.fill(0, size + 1);
    if (size >= 56) {
      this.#block();
      this.#bytes.fill(0);
    }
    this.#view.setBigUint64(56, BigInt(this.#length) * 8n);
    this.#block();
    const result = [];
    for (let i = 0; i < 5; i++) {
      const word = this.#state[i];
      result.push(
        word >>> 24,
        (word >>> 16) & 255,
        (word >>> 8) & 255,
        word & 255,
      );
    }
    return result;
  }
}
module.exports = { Sha1 };
