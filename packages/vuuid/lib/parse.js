'use strict';

const { validate } = require('./validate.js');
function digit(code) {
  return code <= 57 ? code - 48 : (code | 32) - 87;
}
exports.default = function parse(value) {
  if (!validate(value)) throw new TypeError('Invalid UUID');
  const binary = new Uint8Array(16);
  let pos = 0;
  for (let i = 0; i < 16; i++) {
    if (value[pos] === '-') pos++;
    binary[i] =
      digit(value.charCodeAt(pos)) * 16 + digit(value.charCodeAt(pos + 1));
    pos += 2;
  }
  return binary;
};
