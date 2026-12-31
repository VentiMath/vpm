'use strict';

const limit = require('./limit');
const formats = require('./formats');
const { charset, encode, flag } = require('./utils');

module.exports = function stringify(input, options) {
  const opts = options ?? {};
  const depth = limit(opts.depth, Infinity, 'depth');
  const encoding = charset(opts.charset);
  const format = opts.format === undefined ? formats.default : opts.format;
  if (!Object.hasOwn(formats.formatters, format)) throw new TypeError('Unknown format option provided.');
  const finish = formats.formatters[format];
  const custom = opts.encoder;
  if (custom != null && typeof custom !== 'function') throw new TypeError('Encoder has to be a function.');
  const empty = flag(opts.allowEmptyArrays, 'allowEmptyArrays');
  const protectDots = flag(opts.encodeDotInKeys, 'encodeDotInKeys');
  const dots = opts.allowDots ?? protectDots;
  const style = ['brackets', 'comma', 'indices', 'repeat'].includes(opts.arrayFormat) ? opts.arrayFormat : opts.indices === false ? 'repeat' : 'indices';
  if (opts.commaRoundTrip !== undefined && typeof opts.commaRoundTrip !== 'boolean') {
    throw new TypeError('`commaRoundTrip` must be a boolean, or absent');
  }

  const date = typeof opts.serializeDate === 'function' ? opts.serializeDate : d => Date.prototype.toISOString.call(d);
  const filter = typeof opts.filter === 'function' ? opts.filter : null;
  const selection = Array.isArray(opts.filter) ? opts.filter.filter(k => k != null) : null;
  const sort = typeof opts.sort === 'function' ? opts.sort : null;
  const root = filter ? filter('', input) : input;
  if (!root || typeof root !== 'object') return '';
  const output = [];
  const active = new Set(), repeated = new Set();
  const raw = opts.encode === false;
  const encodeKey = !raw && opts.encodeValuesOnly !== true;
  function render(value, kind) {
    if (raw || (kind === 'key' && !encodeKey)) return finish(String(value));
    return finish(custom ? custom(value, encode, encoding, kind, format) : encode(value, null, encoding, kind, format));
  }
  function nameOf(key, rootKey = false) {
    return protectDots && (dots || rootKey) ? String(key).replaceAll('.', '%2E') : String(key);
  }
  function commaItem(item) {
    if (item == null) return '';
    if (item instanceof Date) return date(item);
    if (Array.isArray(item)) {
      if (active.has(item)) return '';
      if (Object.hasOwn(item, 'join')) return String(item);
      active.add(item);
      const joined = item.map(commaItem).join(',');
      active.delete(item);
      return joined;
    }
    if (typeof item.toString === 'function' || typeof item[Symbol.toPrimitive] === 'function') return String(item);
    const scalar = typeof item.valueOf === 'function' ? item.valueOf() : item;
    return Object(scalar) === scalar ? Object.prototype.toString.call(item) : String(scalar);
  }
  function emit(prefix, original, level) {
    let value = filter ? filter(prefix, original) : original;
    if (value instanceof Date) value = date(value);
    if (value === undefined) return;
    if (value === null) {
      if (opts.strictNullHandling === true) { output.push(render(prefix, 'key')); return; }
      value = '';
    }
    if (typeof value !== 'object' || globalThis.Buffer?.isBuffer?.(value)) {
      output.push(render(prefix, 'key') + '=' + render(value, 'value'));
      return;
    }
    if (Array.isArray(value)) {
      if (!value.length && !Object.keys(value).length) {
        if (empty) output.push(render(prefix, 'key') + '[]');
        return;
      }
      if (style === 'comma') {
        const key = opts.commaRoundTrip && value.length === 1 ? prefix + '[]' : prefix;
        const parts = value.map(commaItem);
        const joined = parts.join(',');
        if (filter) {
          const changed = filter(key, joined);
          if (changed !== joined) { emit(key, changed, level + 1); return; }
        }
        if (value.length === 1 && value[0] == null) {
          if (opts.skipNulls) return;
          if (opts.strictNullHandling) { output.push(render(key, 'key')); return; }
        }
        const encoded = parts.map(v => render(v, 'value')).join(',');
        output.push(render(key, 'key') + '=' + encoded);
        return;
      }
    }
    if (active.has(value)) {
      // A filter may terminate recursion by dropping the next field.
      if (!filter || repeated.has(value)) throw new RangeError('Cyclic object value');
      repeated.add(value);
      visit(value, prefix, level);
      repeated.delete(value);
      active.add(value);
    } else visit(value, prefix, level);
  }
  function visit(value, prefix, level) {
    active.add(value);
    const keys = selection ? selection.slice() : Object.keys(value);
    if (sort) keys.sort(sort);
    const array = Array.isArray(value);
    for (const name of keys) {
      const item = value[name];
      if (item === null && opts.skipNulls === true) continue;
      if (level > depth) throw new RangeError('Input depth exceeded depth option of ' + depth);
      let key;
      if (level === 0) key = nameOf(name, true);
      else if (array && style !== 'indices') key = prefix + (style === 'repeat' ? '' : '[]');
      else key = dots && !array ? prefix + '.' + nameOf(name) : prefix + '[' + nameOf(name) + ']';
      emit(key, item, level + 1);
    }
    active.delete(value);
  }
  visit(root, '', 0);
  if (!output.length) return '';
  const sentinel = opts.charsetSentinel === true ? (encoding === 'utf-8' ? 'utf8=%E2%9C%93' : 'utf8=%26%2310003%3B') + (opts.delimiter ?? '&') : '';
  return (opts.addQueryPrefix === true ? '?' : '') + sentinel + output.join(opts.delimiter ?? '&');
};
