'use strict';

// Compile the declared names into connected components. An option's spelling
// never determines its type independently from the rest of its aliases.
function entries(record) {
  if (record === undefined) return [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new TypeError('expected an options dictionary');
  }
  return Object.entries(record);
}
function list(value) {
  if (value === undefined) return [];
  const keys = Array.isArray(value) ? value.slice() : [value];
  for (const key of keys) {
    if (typeof key !== 'string' || !key) throw new TypeError('expected a nonempty flag name');
  }
  return keys;
}
function compile(options) {
  const read = key => Object.hasOwn(options, key) ? options[key] : undefined;
  const bool = read('boolean');
  const strings = list(read('string'));
  const flags = typeof bool === 'boolean' ? [] : list(bool);
  const defaults = new Map(entries(read('default')));
  const stop = read('stopEarly'), tail = read('--'), filter = read('unknown');
  for (const value of [stop, tail]) {
    if (value !== undefined && typeof value !== 'boolean') throw new TypeError('expected a boolean switch');
  }
  if (filter !== undefined && typeof filter !== 'function') throw new TypeError('expected a filter function');

  const aliases = entries(read('alias'));
  const edges = aliases.length ? new Map() : null;
  function adjacent(key) {
    if (!key) throw new TypeError('empty alias');
    if (!edges.has(key)) edges.set(key, []);
    return edges.get(key);
  }
  for (const [key, peers] of aliases) {
    const links = adjacent(key);
    for (const peer of list(peers)) {
      links.push(peer);
      adjacent(peer).push(key);
    }
  }
  const types = new Map();
  function group(key) {
    if (types.has(key)) return types.get(key);
    const spec = {names: [key], text:false, flag:false};
    types.set(key, spec);
    if (!edges) return spec;
    for (const member of spec.names) {
      const links = edges.get(member);
      if (links) for (const alias of links) {
        if (!types.has(alias)) {
          types.set(alias, spec);
          spec.names.push(alias);
        }
      }
    }
    return spec;
  }
  if (edges) for (const key of edges.keys()) group(key);
  for (const key of strings) group(key).text = true;
  for (const key of flags) group(key).flag = true;
  return {types, flags, defaults, stop, tail, filter, switches:bool === true};
}

function convert(value) {
  if (typeof value !== 'string') return value;
  return /^(?:0x[0-9a-f]+|[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:e[+-]?[0-9]+)?)$/i.test(value)
    ? Number(value) : value;
}
const forbidden = new Set(['__proto__', 'constructor', 'prototype']);
function destination(result) {
  // Traverse only records created here. Supplied defaults are opaque, including
  // arrays and objects whose contents happen to look like more options.
  let records, repeats;
  function put(obj, prop, value) {
    if (prop in obj && !Object.hasOwn(obj, prop)) {
      Object.defineProperty(obj, prop, {value, enumerable:true, configurable:true, writable:true});
    } else {
      obj[prop] = value;
    }
  }
  return function store(name, value, mode) {
    let obj = result, prop = name;
    if (name.includes('.')) {
      const parts = name.split('.');
      if (parts[0] === '_' || parts[0] === '--' || parts.some(part => forbidden.has(part))) return;
      prop = parts.pop();
      for (const part of parts) {
        if (!Object.hasOwn(obj, part)) {
          const child = {};
          (records ??= new WeakSet()).add(child);
          put(obj, part, child);
        } else if (!records?.has(obj[part])) {
          throw new TypeError('conflicting argument paths');
        }
        obj = obj[part];
      }
    } else if (name === '_' || name === '--' || forbidden.has(name)) {
      return;
    }
    if (!Object.hasOwn(obj, prop) || mode === 'replace') return put(obj, prop, value);
    if (mode === 'default') return;
    const old = obj[prop];
    if (typeof old === 'boolean' || old === undefined) return put(obj, prop, value);
    if (repeats?.has(old)) return void old.push(value);
    const values = Array.isArray(old) ? [...old, value] : [old, value];
    (repeats ??= new WeakSet()).add(values);
    put(obj, prop, values);
  };
}

function parse(args, options) {
  if (args === '') args = [];
  if (!Array.isArray(args)) throw new TypeError('expected an argument array');
  const words = new Array(args.length);
  for (let i = 0; i < words.length; i++) {
    const word = args[i];
    words[i] = word;
    if (typeof word !== 'string' && !Number.isFinite(word)) throw new TypeError('invalid argument');
  }
  if (options == null) options = {};
  if (Array.isArray(options) || typeof options !== 'object') throw new TypeError('invalid options');
  const {types, flags, defaults, stop, tail, filter, switches} = compile(options);
  const result = {_:[]};
  const store = destination(result);
  const seen = new Set();
  for (const key of flags) {
    const spec = types.get(key);
    if (seen.has(spec)) continue;
    seen.add(spec);
    const source = defaults.has(key) ? key : spec.names.find(name => defaults.has(name));
    const value = source === undefined ? false : defaults.get(source);
    for (const name of spec.names) store(name, spec.text ? value : convert(value), 'replace');
  }

  let end = words.indexOf('--');
  const rest = end < 0 ? [] : words.slice(end + 1);
  if (end < 0) end = words.length;
  let cursor = 0;
  while (cursor < end) {
    const token = words[cursor++];
    if (typeof token !== 'string' || token.length < 2 || token[0] !== '-') {
      if (!filter || filter(token) !== false) result._.push(types.get('_')?.text ? token : convert(token));
      if (stop) {
        for (; cursor < end; cursor++) result._.push(words[cursor]);
      }
      continue;
    }

    const long = token[1] === '-';
    const switchOnly = long && switches && !token.includes('=');
    function emit(key, raw) {
      const spec = types.get(key);
      if (!spec && !switchOnly && filter && filter(token) === false) return;
      const value = spec?.text ? raw : convert(raw);
      if (spec) {
        for (const name of spec.names) store(name, value, spec.flag ? 'replace' : 'append');
      } else store(key, value, 'append');
    }
    function finish(key) {
      const spec = types.get(key);
      const next = cursor < end ? words[cursor] : undefined;
      if (next !== undefined && (long || next)) {
        if (switchOnly || spec?.flag) {
          if (next === 'true' || next === 'false') {
            cursor++;
            return emit(key, next === 'true');
          }
        } else if (typeof next !== 'string' || !/^-(?:[^-]|-[^-])/.test(next)) {
          cursor++;
          return emit(key, next);
        }
      }
      emit(key, spec?.text ? '' : true);
    }
    if (long) {
      const key = token.slice(2);
      const eq = key.indexOf('=', 1);
      if (eq > 0) {
        const name = key.slice(0, eq);
        const payload = key.slice(eq + 1);
        emit(name, types.get(name)?.flag ? payload !== 'false' : payload);
      } else if (key.startsWith('no-') && key.length > 3) emit(key.slice(3), false);
      else finish(key);
      continue;
    }

    // A numeric suffix belongs to the first letter of a short cluster.
    const numericSuffix = /\d$|\d\.$/.test(token);
    for (let offset = 1; offset < token.length; offset++) {
      const key = token[offset], next = token[offset + 1];
      if (!next) {
        if (key !== '-') finish(key);
      } else if (/\W/.test(next) || (numericSuffix && /[a-z]/i.test(key))) {
        const skipEquals = next === '=' && /[a-z]/i.test(key);
        emit(key, token.slice(offset + (skipEquals ? 2 : 1)));
        break;
      } else emit(key, types.get(key)?.text ? '' : true);
    }
  }
  for (const [key, value] of defaults) {
    const spec = types.get(key);
    if (spec) for (const alias of spec.names) store(alias, value, 'default');
    else store(key, value, 'default');
  }
  if (tail) result['--'] = rest;
  else for (const item of rest) result._.push(item);
  return result;
}
module.exports = Object.freeze(parse);
