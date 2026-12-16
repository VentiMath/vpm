'use strict';

const limit = require('./limit');
const { charset, decode, flag } = require('./utils');
const isList = Array.isArray;
const owns = Object.hasOwn;
const proto = Object.prototype;
const indexPattern = /^(?:0|[1-9]\d*)$/;
const record = x => x !== null && typeof x === 'object' &&
  (isList(x) || Object.getPrototypeOf(x) === null || Object.getPrototypeOf(x) === proto);

function copy(value, plain, seen) {
  if (!record(value)) return value;
  if (seen.has(value)) return seen.get(value);
  const out = isList(value) ? new Array(value.length) : (plain || Object.getPrototypeOf(value) === null) ? Object.create(null) : {};
  seen.set(value, out);
  for (const k of Object.keys(value)) {
    Object.defineProperty(out, k, { value: copy(value[k], plain, seen), enumerable: true, configurable: true, writable: true });
  }
  return out;
}

function entities(text) {
  return text.replace(/&#(\d+);/g, (_, n) => +n <= 0x10ffff ? String.fromCodePoint(+n) : '�').toWellFormed();
}

function dotted(text) {
  let level = 0, result = '', start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '[') level++;
    else if (text[i] === ']' && level) level--;
    else if (!level && text[i] === '.') {
      let end = i + 1;
      while (end < text.length && text[end] !== '.' && text[end] !== '[' && text[end] !== ']') end++;
      if (end === i + 1) continue;
      result += text.slice(start, i) + '[' + text.slice(i + 1, end) + ']';
      start = end;
      i = end - 1;
    }
  }
  return result + text.slice(start);
}

// Bracket assignments take priority, including names containing '='.
function equals(field) {
  const end = field.indexOf(']=');
  if (end >= 0) return end + 1;
  const at = field.indexOf('=');
  if (at < 0 || field.indexOf('=', at + 1) < 0) return at;
  const open = field.search(/\[|%5b/i);
  if (open >= 0 && open < at) {
    const close = field.search(/%5d=/i);
    if (close >= 0) return close + 3;
  }
  return at;
}

function compact(root) {
  const queue = [root], seen = new Set(queue);
  for (const obj of queue) {
    let count = 0;
    const list = isList(obj);
    for (const k of Object.keys(obj)) {
      const item = obj[k];
      if (list && !indexPattern.test(k)) delete obj[k];
      if (list && indexPattern.test(k) && +k < 0xffffffff && item !== undefined) obj[count++] = item;
      if (record(item) && !seen.has(item)) { seen.add(item); queue.push(item); }
    }
    if (list) obj.length = count;
  }
  return root;
}

module.exports = function parse(input, options) {
  const o = options ?? {};
  const depth = o.depth === false ? 0 : limit(o.depth, 5, 'depth');
  const max = limit(o.arrayLimit, 20, 'arrayLimit');
  const count = limit(o.parameterLimit, 1000, 'parameterLimit');
  const plain = o.plainObjects === true;
  const prototypes = plain || o.allowPrototypes === true;
  const arrays = o.parseArrays !== false;
  const empty = flag(o.allowEmptyArrays, 'allowEmptyArrays');
  const escapedDots = flag(o.decodeDotInKeys, 'decodeDotInKeys');
  const dots = o.allowDots ?? escapedDots;
  const strict = o.throwOnLimitExceeded;
  if (strict !== undefined && typeof strict !== 'boolean') throw new TypeError('`throwOnLimitExceeded` option must be a boolean');
  const policy = o.duplicates === undefined ? 'combine' : o.duplicates;
  if (!['combine', 'first', 'last'].includes(policy)) throw new TypeError('The duplicates option must be either combine, first, or last');
  const custom = o.decoder;
  if (custom != null && typeof custom !== 'function') throw new TypeError('Decoder has to be a function.');
  let encoding = charset(o.charset);
  const make = () => plain ? Object.create(null) : {};
  const output = make();
  if (input == null || input === '') return output;
  const fields = Object.create(null);
  let overflow, conflicts, pairs, needsCompaction = false;

  function failArray() {
    if (strict) throw new RangeError('Array limit exceeded. Only ' + max + ' element' + (max === 1 ? '' : 's') + ' allowed in an array.');
  }
  // Overflow is metadata, never a field that can collide with a form key.
  function spill(list, length) {
    failArray();
    const obj = make();
    for (const k of Object.keys(list)) obj[k] = list[k];
    (overflow ??= new WeakMap()).set(obj, length);
    return obj;
  }
  function append(target, value) {
    if (isList(target)) {
      if (target.length < max || (needsCompaction && Object.keys(target).length < max)) { target.push(value); return target; }
      target = spill(target, target.length);
    }
    const at = overflow.get(target);
    target[at] = value;
    overflow.set(target, at + 1);
    return target;
  }
  function sequence(items) {
    if (items.length > max) return spill(items, items.length);
    return items;
  }
  function conflict(first, second) {
    const result = sequence([first, second]);
    (conflicts ??= new WeakSet()).add(result);
    return result;
  }
  function merge(left, right) {
    const a = isList(left) || overflow?.has(left);
    const b = isList(right) || overflow?.has(right);
    if (!record(left)) {
      if (!b) return record(right) ? conflict(left, right) : sequence([left, right]);
      if (isList(right)) {
        const joined = [left].concat(right);
        if (joined.length !== Object.keys(joined).length) needsCompaction = true;
        return Object.keys(joined).length > max ? spill(joined, joined.length) : joined;
      }
      const result = spill([left], 1);
      return merge(result, right);
    }
    if (!record(right)) {
      if (a) return append(left, right);
      if (o.strictMerge !== false && conflicts?.has(left)) {
        const indices = Object.keys(left).filter(k => indexPattern.test(k) && +k < 0xffffffff);
        if (indices.length) {
          if (indices.length >= max) failArray();
          left[+indices.at(-1) + 1] = right;
          return left;
        }
      }
      if (o.strictMerge !== false || (right && typeof right === 'object')) return conflict(left, right);
      if (right && right !== '__proto__' && (prototypes || !owns(proto, right))) left[right] = true;
      return left;
    }
    if (typeof input !== 'string') {
      pairs ??= new WeakMap();
      if (pairs.get(left)?.has(right)) return left;
      if (!pairs.has(left)) pairs.set(left, new WeakSet());
      pairs.get(left).add(right);
    }
    const byIndex = a && b;
    if ((!a && overflow?.has(right)) || (!b && overflow?.has(left))) (conflicts ??= new WeakSet()).add(left);
    if (a && !b) {
      if (isList(left)) {
        const before = left;
        left = make();
        for (const i of Object.keys(before)) if (before[i] !== undefined && indexPattern.test(i)) left[i] = before[i];
        if (conflicts?.has(before)) conflicts.add(left);
      } else overflow.delete(left);
    } else if (a && b && isList(left) && !isList(right)) {
      if (conflicts?.has(left)) {
        left = Object.assign(make(), left);
        conflicts.add(left);
        return merge(left, right);
      }
      left = spill(left, left.length);
    }
    for (const k of Object.keys(right)) {
      if (k === '__proto__') {
        if (typeof input !== 'string') Object.defineProperty(left, k, {value: right[k], writable: true, enumerable: true, configurable: true});
        continue;
      }
      if (!owns(left, k)) {
        left[k] = right[k];
        if (a && b && !isList(left)) {
          if (indexPattern.test(k)) overflow.set(left, Math.max(overflow.get(left), +k + 1));
          else { overflow.delete(left); (conflicts ??= new WeakSet()).add(left); }
        }
      } else if (byIndex && !(record(left[k]) && record(right[k]))) {
        left = append(left, right[k]);
      } else left[k] = merge(left[k], right[k]);
    }
    return left;
  }

  const read = (text, kind) => custom ? custom(text, decode, encoding, kind) : decode(text, null, encoding);
  function convert(text) {
    const val = read(text, 'value');
    if (val === undefined) needsCompaction = true;
    if (isList(val)) {
      needsCompaction = true;
      return val[Symbol.isConcatSpreadable] === false ? [val] : val.slice();
    }
    return o.interpretNumericEntities === true && encoding === 'iso-8859-1' && typeof val === 'string' ? entities(val) : val;
  }
  if (typeof input === 'string') {
    const delimiter = typeof o.delimiter === 'string' || o.delimiter instanceof RegExp ? o.delimiter : '&';
    const query = o.ignoreQueryPrefix && input[0] === '?' ? input.slice(1) : input;
    const source = delimiter === '&' ? query : query.replace(/%5b/gi, '[').replace(/%5d/gi, ']');
    const parts = source.split(delimiter, count >= 0xffffffff ? undefined : count + Number(!!strict));
    if (strict && parts.length > count) throw new RangeError('Parameter limit exceeded. Only ' + count + ' parameter' + (count === 1 ? '' : 's') + ' allowed.');
    let sentinel = -1;
    if (o.charsetSentinel === true) {
      sentinel = parts.findIndex(s => s.startsWith('utf8='));
      const tag = parts[sentinel]?.toLowerCase();
      if (tag === 'utf8=%e2%9c%93') encoding = 'utf-8';
      if (tag === 'utf8=%26%2310003%3b') encoding = 'iso-8859-1';
    }
    for (let i = 0; i < parts.length; i++) {
      if (i === sentinel) continue;
      const field = parts[i];
      const separator = equals(field);
      let key = read(separator < 0 ? field : field.slice(0, separator), 'key');
      if (key == null) continue;
      if (typeof key !== 'string') key = String(key);
      if (escapedDots) key = key.replace(/%2e/gi, '%2E');
      const bracket = key.endsWith('[]');
      const body = separator < 0 ? '' : field.slice(separator + 1);
      let val;
      if (separator < 0) val = o.strictNullHandling === true ? null : '';
      else if (o.comma && body.includes(',')) {
        const group = body.split(',').map(convert);
        if (strict && group.length > max) failArray();
        val = sequence(bracket ? [group] : group);
      } else val = convert(body);
      if (!owns(fields, key)) fields[key] = val;
      else if (policy === 'combine' || bracket) {
        let prior = fields[key];
        if (!isList(prior) && !overflow?.has(prior)) prior = sequence([prior]);
        if (isList(val) || overflow?.has(val)) {
          if (isList(val) && val.length !== Object.keys(val).length && isList(prior)) prior = sequence(prior.concat(val));
          else for (const k of Object.keys(val)) prior = append(prior, val[k]);
        } else prior = append(prior, val);
        fields[key] = prior;
      } else if (policy === 'last') fields[key] = val;
    }
  } else {
    const seen = new Map();
    for (const key of Object.keys(input)) {
      const v = input[key];
      if (strict && isList(v) && key.endsWith('[]')) {
        const existing = v[key.slice(0, -2)];
        if (isList(existing) && existing.length >= max) failArray();
      }
      fields[key] = o.comma && typeof v === 'string' && v.includes(',') ? sequence(v.split(',')) : copy(v, plain, seen);
    }
    needsCompaction = true;
  }

  function literal(s) { return escapedDots ? s.replace(/%2e/gi, '.') : s; }
  function insert(key, value) {
    if (key === '__proto__' || (!prototypes && owns(proto, key))) return;
    output[key] = owns(output, key) ? merge(output[key], value) : value;
  }
  for (const raw of Object.keys(fields)) {
    if (!raw) continue;
    const name = dots && raw.includes('.') ? dotted(raw) : raw;
    let pos = name.indexOf('[');
    let node = fields[raw];
    if (pos < 0) { insert(literal(name), node); continue; }
    const root = literal(name.slice(0, pos));
    const path = [];
    if (!depth) {
      if (pos || !name.endsWith(']')) { insert(literal(name), node); continue; }
      path.push(name.slice(1, -1));
      pos = -1;
    }
    if (!prototypes && owns(proto, root)) continue;
    while (pos >= 0) {
      if (path.length >= depth) {
        if (o.strictDepth === true) throw new RangeError('Input depth exceeded depth option of ' + depth + ' and strictDepth is true');
        path.push(name.slice(pos));
        break;
      }
      let end = pos + 1, level = 1;
      while (end < name.length && level) {
        if (name[end] === '[') level++;
        if (name[end] === ']') level--;
        end++;
      }
      path.push(level ? name.slice(pos) : name.slice(pos + 1, end - 1));
      pos = name.indexOf('[', end);
    }
    if (!prototypes && path.some(k => owns(proto, k))) continue;
    for (let i = path.length - 1; i >= 0; i--) {
      const k = literal(path[i]);
      if (k === '' && arrays) {
        if (empty && (node === '' || (node === null && o.strictNullHandling))) node = [];
        else if (!isList(node) && !overflow?.has(node)) node = sequence([node]);
      } else if (arrays && indexPattern.test(k) && +k < 0xffffffff) {
        if (+k >= max) {
          const obj = make();
          obj[k] = node;
          node = spill(obj, +k + 1);
        } else {
          const list = [];
          list[k] = node;
          if (k !== '0') needsCompaction = true;
          node = list;
        }
      } else {
        const obj = make();
        if (k !== '__proto__') obj[k || '0'] = node;
        node = obj;
      }
    }
    if (root) insert(root, node);
    else for (const k of Object.keys(node)) insert(k, node[k]);
  }
  return needsCompaction && !o.allowSparse ? compact(output) : output;
};
