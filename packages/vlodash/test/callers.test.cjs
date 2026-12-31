'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const _ = require('vlodash');

test('the sidebar wrapper, ESM, CJS and the hook subpath share their helpers', async () => {
  const api = await import('vlodash');
  assert.equal(api.default, _);
  for (const key of Object.keys(_)) assert.equal(api[key], _[key], key);
  assert.equal((await import('vlodash/isEqual')).default, _.isEqual);
  assert.equal(require('vlodash/isEqual'), _.isEqual);
  assert.deepEqual(_(30).times(i => ({ key: i })), Array.from({ length: 30 }, (_, key) => ({ key })));
  assert.notEqual(api.uniqueId('label'), _.uniqueId('label'));
});
test('merge preserves unmodified theme options, joins arrays by index and isolates state', () => {
  const defaults = { form: { active: true }, rows: [{ id: 7, dense: false }, { id: 9 }] };
  const patched = _.merge({}, defaults, { rows: [{ dense: true }], form: { active: undefined } });
  assert.deepEqual(patched.rows, [{ id: 7, dense: true }, { id: 9 }]);
  assert.equal(patched.form.active, true);
  assert.notEqual(patched.form, defaults.form);
  _.set(patched, 'form.nested[0].label', 'violet');
  assert.deepEqual(patched.form.nested, [{ label: 'violet' }]);
  assert.deepEqual(defaults.form, { active: true });
  assert.equal(defaults.rows[0].dense, false);
  assert.deepEqual(_.defaults({ a: null, b: false }, { a: 2, b: true, c: 0 }), { a: null, b: false, c: 0 });
});
test('path writes check all segments before creating or mutating branches', () => {
  for (const path of ['a.__proto__.bad', 'a["constructor"].name', ['b', 'prototype', 'bad']]) {
    const out = {};
    assert.equal(_.set(out, path, 7), out);
    assert.deepEqual(out, {});
  }
  const proto = { inherited: { enabled: true } };
  const target = Object.create(proto);
  _.setWith(target, 'inherited.enabled', false);
  assert.equal(proto.inherited.enabled, true);
  const values = Object.assign(Object.create(proto), { safe: true });
  assert.deepEqual(_.defaults({}, values), { safe: true });
  assert.deepEqual(_.merge({}, values), { safe: true });
  const source = JSON.parse('{"__proto__":{"value":42},"constructor":{"prototype":{}},"safe":2}');
  assert.deepEqual(_.merge({}, source), { safe: 2 });
  assert.deepEqual(_.set({}, 'entry["a.b"]', 8), { entry: { 'a.b': 8 } });
});
test('chart cloning and deep comparisons preserve cycles and distinct containers', () => {
  const points = [2, 3], root = { series: [points, points], at: new Date(5), mask: new Uint8Array([1]) };
  root.self = root;
  root[Symbol.for('label')] = 'x';
  const copy = _.cloneDeep(root);
  assert.equal(copy.self, copy);
  assert.equal(copy.series[0], copy.series[1]);
  assert.notEqual(copy.series[0], points);
  assert.notEqual(copy.mask.buffer, root.mask.buffer);
  assert.equal(_.isEqual(root, copy), true);
  copy.series[0].push(8);
  assert.equal(_.isEqual(root, copy), false);
  assert.equal(_.clone(root).series, root.series);
  assert.equal(_.isEqual({ x: undefined }, {}), false);
  assert.equal(_.isEqual(new Map([['a','b']]), new Map([['b','a']])), false);
  assert.equal(_.isEqual(new Set(['a','b']), new Set(['b','a'])), true);
  assert.equal(_.isEqual([NaN, -0], [NaN, 0]), true);
  assert.equal(_.merge({}, root).self.series[0][0], 2);
});
test('navigation selection, filters, settings changes and stable notification order', () => {
  const items = [{ id: 3, time: 8 }, { id: 1, time: 10 }, { id: 2, time: 10 }];
  assert.equal(_.find(items, { id: 1 }), items[1]);
  assert.deepEqual(_.reject(items, { time: 10 }), [items[0]]);
  assert.deepEqual(_.map(_.orderBy(items, ['time'], ['desc']), 'id'), [1, 2, 3]);
  assert.deepEqual(_.filter(undefined, { id: 1 }), []);
  assert.deepEqual(_.xor([1, 1, 2], [2, 3]), [1, 3]);
  assert.deepEqual(_.xor([1], [1], [1]), []);
  assert.equal(_.some([undefined], () => true), true);
  const missing = { id: undefined };
  assert.equal(_.find([{}, missing], { id: undefined }), missing);
  assert.deepEqual(_.transform({ x: 3, y: 6 }, (acc, v, k) => { acc[k] = 2 * v; }, {}), { x: 6, y: 12 });
});
test('navigation search normalizes accents and preview truncation keeps whole graphemes', () => {
  assert.equal(_.deburr('Málaga, Søren, Æther, e\u0301'), 'Malaga, Soren, Aether, e');
  assert.equal(_.truncate('👩🏽‍💻abcdef', { length: 4 }), '👩🏽‍💻...');
  assert.equal(_.truncate('日本語', { length: 3 }), '日本語');
  assert.equal(_.truncate('abcdef', { length: 4, omission: '…' }), 'abc…');
  assert.equal(_.truncate('x'.repeat(161), { length: 160 }), 'x'.repeat(157) + '...');
});
test('debounce keeps the receiver and latest argument, supports flush, cancel and re-entry', async () => {
  const calls = [];
  const field = { update: _.debounce(function (x) {
    assert.equal(this, field);
    calls.push(x);
    if (x === 2) this.update(3);
    return x;
  }, 0) };
  field.update(1);
  field.update(2);
  assert.equal(field.update.flush(), 2);
  assert.equal(field.update.flush(), 3);
  field.update(4);
  field.update.cancel();
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.deepEqual(calls, [2, 3]);
  const leading = _.debounce(x => calls.push(x), 10, { leading: true });
  leading(5);
  leading.flush();
  leading(6);
  leading(7);
  leading.flush();
  assert.deepEqual(calls, [2, 3, 5, 6, 7]);
});

test('short and long label lists deduplicate and use the same equality rule', () => {
  for (const size of [3, 25]) {
    assert.deepEqual(_.xor([...Array(size).fill(NaN), -0, 1, 1], [NaN]), [0, 1]);
    assert.deepEqual(_.xor(Array(size).fill('id'), ['new']), ['id', 'new']);
  }
});
test('clone preserves data properties, shared buffers and symbol fields without inheriting them', () => {
  const source = JSON.parse('{"__proto__":{"private":7}}');
  const token = Symbol('token');
  source[token] = { enabled: true };
  const bytes = new ArrayBuffer(12);
  source.first = new Uint8Array(bytes, 2, 6);
  source.second = new DataView(bytes, 4, 3);
  const copy = _.cloneDeep(source);
  assert.equal(copy.private, undefined);
  assert.deepEqual(copy.__proto__, { private: 7 });
  assert.equal(Object.getPrototypeOf(copy), Object.prototype);
  assert.notEqual(copy[token], source[token]);
  assert.notEqual(copy.first.buffer, bytes);
  assert.equal(copy.first.buffer, copy.second.buffer);
  assert.equal(copy.second.byteLength, 3);
});

test('navigation distinguishes duplicate labels and counts inherited names as data', () => {
  const titles = ['Practice & Library', 'Home', 'Practice & Library', '__proto__',
    'toString', 'constructor', '__proto__', 'résumé'];
  const pages = titles.map(title => Object.freeze({ title }));
  const totals = _.countBy(Object.freeze(pages), 'title');
  assert.equal(Object.getPrototypeOf(totals), Object.prototype);
  assert.deepEqual(totals, {
    'Practice & Library': 2, Home: 1, ['__proto__']: 2, toString: 1, constructor: 1, résumé: 1
  });
  assert.deepEqual(pages.filter(p => totals[p.title] > 1).map(p => p.title),
    ['Practice & Library', 'Practice & Library', '__proto__', '__proto__']);
  assert.deepEqual(_.countBy(null), {});
  assert.deepEqual(_.countBy([{}, null, {title: 'X'}], 'title'), { undefined: 2, X: 1 });
});

test('countBy accepts one-argument callbacks, preserves symbols and merges equivalent property keys', () => {
  const item = Symbol('item');
  const counts = _.countBy({a: 1, b: '1', c: item, d: item}, function (value) {
    assert.equal(arguments.length, 1);
    return value;
  });
  assert.deepEqual(counts, { 1: 2, [item]: 2 });
  assert.deepEqual(_.countBy([false, false, true]), { false: 2, true: 1 });
});
