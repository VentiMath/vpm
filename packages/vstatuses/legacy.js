"use strict";
// Explicit statuses 2 contract for HTTP callers that still require it.
const current = require('./index.js');
const message = Object.create(null), code = Object.create(null);
for (const number of current.codes) {
  if (number === 104) continue;
  const phrase = number === 413 ? 'Payload Too Large' : number === 422 ? 'Unprocessable Entity' : current.message[number];
  message[number] = phrase;
  code[phrase.toLowerCase()] = number;
}
const codes = Object.freeze(Object.keys(message).map(Number));
Object.freeze(message); Object.freeze(code);
function status(value) {
  if (typeof value === 'number') {
    const phrase = message[value];
    if (phrase !== undefined) return phrase;
    throw new Error('invalid status code: ' + value);
  }
  if (typeof value !== 'string') throw new TypeError('code must be a number or string');
  const a = value.charCodeAt(0), b = value.charCodeAt(1), c = value.charCodeAt(2);
  if (value.length === 3 && a >= 48 && a <= 57 && b >= 48 && b <= 57 && c >= 48 && c <= 57) {
    const phrase = message[value];
    if (phrase !== undefined) return phrase;
    throw new Error('invalid status code: ' + value);
  }
  const number = code[value.toLowerCase()];
  if (number !== undefined) return number;
  throw new Error('invalid status message: "' + value + '"');
}
const flags = values => Object.freeze(Object.assign(Object.create(null), Object.fromEntries(values.map(value => [value, true]))));
module.exports = Object.freeze(Object.assign(status, {
  message, code, codes,
  empty: flags(codes.filter(current.isEmpty)),
  redirect: flags([...codes.filter(current.isRedirect), 305]),
  retry: flags(codes.filter(current.isRetry)),
}));
