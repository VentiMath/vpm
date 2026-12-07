'use strict';
// Independent bounded duration scanner and magnitude-based formatter.
const units = new Map();
for (const [scale, aliases] of [
  [1, 'ms msec msecs millisecond milliseconds'],
  [1000, 's sec secs second seconds'],
  [60000, 'm min mins minute minutes'],
  [3600000, 'h hr hrs hour hours'],
  [86400000, 'd day days'],
  [604800000, 'w week weeks'],
  [31557600000, 'y yr yrs year years'],
]) for (const alias of aliases.split(' ')) units.set(alias, scale);
const display = [[86400000, 'd', 'day'], [3600000, 'h', 'hour'], [60000, 'm', 'minute'], [1000, 's', 'second']];
const digit = code => code >= 48 && code <= 57;

function parse(text) {
  if (text.length > 100) return undefined;
  let cursor = text.charCodeAt(0) === 45 ? 1 : 0;
  const first = cursor;
  while (digit(text.charCodeAt(cursor))) cursor++;
  if (text.charCodeAt(cursor) === 46) {
    const fraction = ++cursor;
    while (digit(text.charCodeAt(cursor))) cursor++;
    if (cursor === fraction) return undefined;
  } else if (cursor === first) return undefined;
  const endNumber = cursor;
  while (text.charCodeAt(cursor) === 32) cursor++;
  const scale = cursor === text.length ? 1 : units.get(text.slice(cursor).toLowerCase());
  return scale === undefined ? undefined : Number(text.slice(0, endNumber)) * scale;
}

module.exports = function ms(value, options) {
  if (typeof value === 'string' && value.length) return parse(value);
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw new TypeError('value must be a non-empty string or a finite number');
  const long = Boolean(options && options.long), magnitude = Math.abs(value);
  if (magnitude < 1000) return value + (long ? ' ms' : 'ms');
  const unit = display[magnitude < 60000 ? 3 : magnitude < 3600000 ? 2 : magnitude < 86400000 ? 1 : 0];
  const rounded = Math.round(magnitude / unit[0]);
  const number = value < 0 ? -rounded : rounded;
  return long ? number + ' ' + unit[2] + (rounded === 1 ? '' : 's') : number + unit[1];
};
