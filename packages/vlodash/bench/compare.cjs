'use strict';
const assert = require('node:assert/strict'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const upstream = path.resolve(root, '../../scripts/lodash-conformance/node_modules/lodash');
const entries = Array.from({ length: 64 }, (_, id) => ({ id, time: id % 11, name: 'item' + id }));
const settings = { layout: { style: 'vertical', config: { fold: true, width: 240 } },
  palette: { mode: 'light', primary: { main: '#123456' } }, sizes: [4, 8, 12] };
const custom = { layout: { config: { fold: false } }, palette: { mode: 'dark' } };
const form = { ...settings, labels: entries.slice(0, 12) };
const previous = JSON.parse(JSON.stringify(form));
const title = 'École, São Paulo, Malmö';
const pages = entries.map(({ id }) => ({ title: id % 4 ? 'page' + (id % 15) : 'Practice & Library' }));
const cases = [
  ['Count repeated navigation titles', _ => () => _.countBy(pages, 'title'), value => {
    assert.equal(value['Practice & Library'], 16);
    assert.equal(Object.values(value).reduce((a, b) => a + b, 0), 64);
  }],
  ['Find navigation item', _ => {
    let i = 0;
    return () => _.find(entries, { id: i++ % 64 }).name;
  }, value => assert.match(value, /^item\d+$/)],
  ['Merge layout settings', _ => () => _.merge({}, settings, custom), value => {
    assert.deepEqual(value.layout.config, { fold: false, width: 240 });
    assert.equal(value.palette.mode, 'dark');
  }],
  ['Compare unchanged form', _ => () => _.isEqual(form, previous), value => assert.equal(value, true)],
  ['Sort notifications', _ => () => _.orderBy(entries, ['time'], ['desc']), value => {
    assert.equal(value[0].id, 10);
    assert.equal(value.length, 64);
  }],
  ['Clone chart data', _ => () => _.cloneDeep(entries), value => {
    assert.notEqual(value[0], entries[0]);
    assert.deepEqual(value, entries);
  }],
  ['Normalize search text', _ => () => _.deburr(title), value => assert.equal(value, 'Ecole, Sao Paulo, Malmo')],
  ['Toggle a label', _ => () => _.xor([3, 4, 7, 11, 13], [7]), value => assert.deepEqual(value, [3, 4, 11, 13])],
].map(([name, setup, validate]) => ({ name, make: file => setup(require(file)), validate }));
require('../../../scripts/bench-process.cjs').run({
  root, upstream, vpm: root, cases,
  files: ['index.cjs','index.mjs','isEqual.cjs','isEqual.mjs','objects.cjs','collections.cjs','text.cjs',
    'debounce.cjs','package.json','PROVENANCE.json','bench/compare.cjs','../../scripts/lodash-conformance/package-lock.json']
}).catch(error => { console.error(error); process.exitCode = 1; });
