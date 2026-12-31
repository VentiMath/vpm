'use strict';

const randomBytes = require('./rng.js').default;
const gregorianOffset = 12219292800000;
const word = 2 ** 32;
let localNode;
let last;

// UUID 9 keeps a process-local clock for implicit fields. Explicit node IDs
// belong to their own call and must not replace the generated node.
module.exports = function timeBytes(options) {
  const ms = options.msecs ?? Date.now();
  const tick = options.nsecs ?? (last?.ms === ms ? last.tick + 1 : 0);
  if (tick >= 10000)
    throw new RangeError('UUID v1 time slots exhausted for this millisecond');
  // Split milliseconds before converting to 100 ns units. Both products
  // stay within the exact integer range even at the final 60-bit timestamp.
  const msSinceEpoch = ms + gregorianOffset;
  const low = (msSinceEpoch >>> 0) * 10000 + tick;
  const high = Math.floor(msSinceEpoch / word) * 10000 + Math.floor(low / word);
  if (high < 0 || high >= 2 ** 28)
    throw new RangeError('UUID v1 timestamp out of range');

  let node = options.node ?? localNode;
  let sequence = options.clockseq ?? last?.sequence;
  if (!node || sequence === undefined) {
    const seed =
      options.random ?? (options.rng ? options.rng() : randomBytes());
    if (!node) {
      node = Uint8Array.from(seed.slice(0, 6));
      node[0] |= 1;
      localNode = node;
    }
    sequence ??= (seed[6] * 256 + seed[7]) & 0x3fff;
  }
  if (
    options.clockseq === undefined &&
    last &&
    (ms < last.ms || (ms === last.ms && tick < last.tick))
  ) {
    sequence = (sequence + 1) & 0x3fff;
  }

  const id = new Uint8Array(16);
  id[0] = low >>> 24;
  id[1] = low >>> 16;
  id[2] = low >>> 8;
  id[3] = low;
  id[4] = high >>> 8;
  id[5] = high;
  id[6] = 0x10 | (high >>> 24);
  id[7] = high >>> 16;
  id[8] = 0x80 | (sequence >>> 8);
  id[9] = sequence;
  id.set(node, 10);
  last = { ms, tick, sequence };
  return id;
};
