'use strict';
const path = require('node:path');
const ms = require('vms');
const parent = /(?:^|[\\/])\.\.(?:[\\/]|$)/;
const names = ['acceptRanges', 'cacheControl', 'etag', 'lastModified', 'immutable', 'dotfiles',
  'extensions', 'index', 'start', 'end', 'highWaterMark', 'maxAge', 'maxage', 'root'];

function list(value, name) {
  if (value == null || value === false) return Object.freeze([]);
  const items = typeof value === 'string' ? [value] : Array.isArray(value) ? Array.from(value) : [value];
  for (const item of items) {
    if (typeof item !== 'string' || !item || item.includes('\0') || path.isAbsolute(item) ||
        path.win32.isAbsolute(item) || parent.test(item) || name === 'extensions' && /[\\/]/.test(item))
      throw new TypeError(name + ' option must contain relative names without parent traversal');
  }
  return Object.freeze(items);
}

module.exports = function configure(input) {
  if (input != null && (typeof input !== 'object' || Array.isArray(input))) throw new TypeError('options must be an object');
  const options = {};
  // Lookup intentionally includes inherited options used by Express download()
  // and serve-static. Each supported getter is evaluated exactly once.
  for (const name of names) {
    const value = input?.[name];
    if (value !== undefined) options[name] = Array.isArray(value) ? Object.freeze(Array.from(value)) : value;
  }
  for (const name of ['start', 'end', 'highWaterMark']) {
    const value = options[name], minimum = name === 'highWaterMark' ? 1 : 0;
    if (value !== undefined && (!Number.isSafeInteger(value) || value < minimum))
      throw new TypeError(name + ' must be a ' + (minimum ? 'positive' : 'non-negative') + ' safe integer');
  }
  if (options.end !== undefined && options.end < (options.start ?? 0)) throw new RangeError('end must be at least start');
  const dotfiles = options.dotfiles ?? 'ignore';
  if (!['allow', 'deny', 'ignore'].includes(dotfiles)) throw new TypeError('dotfiles must be allow, deny, or ignore');
  if (options.root !== undefined && typeof options.root !== 'string') throw new TypeError('root must be a string');
  const value = options.maxAge ?? options.maxage;
  const duration = typeof value === 'number' ? value : typeof value === 'string' && value ? ms(value) : 0;
  return Object.freeze({
    options: Object.freeze(options),
    root: options.root ? path.resolve(options.root) : null,
    dotfiles,
    index: list(options.index === undefined ? 'index.html' : options.index, 'index'),
    extensions: list(options.extensions, 'extensions'),
    age: duration === undefined || Number.isNaN(duration) ? 0 : Math.max(0, Math.min(31536000000, duration)),
    acceptRanges: options.acceptRanges === undefined || Boolean(options.acceptRanges),
    cacheControl: options.cacheControl === undefined || Boolean(options.cacheControl),
    etag: options.etag === undefined || Boolean(options.etag),
    lastModified: options.lastModified === undefined || Boolean(options.lastModified),
    immutable: Boolean(options.immutable),
  });
};
module.exports.parent = parent;
