'use strict';

const hex = Array.from({ length: 256 }, (_, n) =>
  n.toString(16).padStart(2, '0'),
);

// Only callers with a validated input range use this formatter directly.
exports.unsafeStringify = function format(bytes, start = 0) {
  let text = '';
  for (let i = 0; i < 16; i++) {
    if (i === 4 || i === 6 || i === 8 || i === 10) text += '-';
    text += hex[bytes[start + i]];
  }
  return text;
};
