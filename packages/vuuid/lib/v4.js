'use strict';
const { bytes, destination, optionsObject, output } = require('./bytes.js');
const rng = require('./rng.js').default;
const provider = globalThis.crypto;
function v4(options, buffer, offset) {
  if (
    options == null &&
    buffer == null &&
    offset === undefined &&
    typeof provider?.randomUUID === 'function'
  )
    return provider.randomUUID();
  options = optionsObject(options);
  offset = destination(buffer, offset);
  // Own the bytes before modifying version and variant, including custom RNGs.
  const supplied = options.random;
  let value;
  if (supplied === undefined && options.rng === undefined) {
    value = rng();
  } else {
    const input = bytes(
      supplied === undefined ? options.rng() : supplied,
      16,
      'Random input',
    );
    value = new Uint8Array(16);
    for (let i = 0; i < 16; i++) value[i] = input[i];
  }
  value[6] = (value[6] & 15) | 64;
  value[8] = (value[8] & 63) | 128;
  return output(value, buffer, offset);
}
exports.v4 = v4;
