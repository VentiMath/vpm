'use strict';
const assert = require('node:assert/strict');
const candidate = process.env.VPM_LEAF_INSTALL
  ? require('node:module').createRequire(process.env.VPM_LEAF_INSTALL + '/package.json')('vlodash')
  : require(process.argv[2] || '../../packages/vlodash');
const app = require('lodash-app'), current = require('lodash');
assert.equal(app.VERSION, '4.17.21');
assert.equal(current.VERSION, '4.18.1');
assert.equal(Object.keys(candidate).length, 24);
let count = 0;
function compare(name, sample) {
  const actual = sample(candidate);
  for (const control of [app, current]) {
    assert.deepEqual(actual, sample(control), name + ' against ' + control.VERSION);
    count++;
  }
}
for (let i = 0; i < 256; i++) {
  const id = i % 13, label = String.fromCharCode(i + 128);
  const rows = Array.from({ length: i % 32 }, (_, index) => ({
    id: index, time: (i + index) % 7, slug: 'item' + index, active: index % 2 === 0
  }));
  const titles = ['Practice & Library', 'Contest', 'Résumé', '__proto__', 'constructor', 'toString'];
  const pages = rows.map(row => ({ title: titles[(row.id + i) % titles.length] }));
  compare('countBy title', _ => _.countBy(pages, 'title'));
  compare('countBy callback', _ => _.countBy(rows, row => row.time));
  compare('find', _ => _.find(rows, { id }));
  compare('filter', _ => _.filter(rows, item => item.time === i % 7));
  compare('reject', _ => _.reject(rows, { active: false }));
  compare('some', _ => _.some(rows, item => item.id === id));
  compare('map', _ => _.map(rows, item => item.slug));
  compare('orderBy', _ => _.orderBy(rows, ['time'], ['desc']));
  compare('sortBy', _ => _.sortBy(rows, item => item.time));
  compare('xor', _ => _.xor([2, 5, 3, 5, 7], [id]));
  compare('transform', _ => _.transform({ rows, id }, (out, v, key) => {
    if (_.isObject(v) && !_.isEmpty(v)) out[key] = v;
  }, {}));
  const state = { visible: true, options: { offset: id }, slots: [{ id, label }, { id: 6 }] };
  compare('merge', _ => _.merge({}, state, { slots: [{ id: i }] }, { visible: false },
    { options: { offset: undefined, title: 'contest' } }));
  compare('defaults', _ => _.defaults({ visible: false, title: undefined }, state, { title: label }));
  compare('setWith', _ => _.setWith(_.clone({ id }), 'settings.tabs[0].value', label));
  compare('set', _ => _.set({}, 'layout.config.navbar.folded', id % 2 === 1));
  compare('cloneDeep', _ => _.cloneDeep({ rows, date: new Date(i), key: label }));
  compare('isEqual', _ => _.isEqual(state, _.cloneDeep(state)));
  compare('isEqual changed', _ => _.isEqual(state, { ...state, slots: state.slots.slice(1) }));
  compare('deburr', _ => _.deburr('résumé' + label));
  compare('truncate', _ => _.truncate('αβ 👋🏾 ' + 'text '.repeat(i % 40), { length: 160 }));
  compare('times', _ => _(i % 31).times(n => ({ key: n })));
  compare('uniqueId', _ => _.uniqueId('row-'));
  compare('debounce', _ => {
    const emissions = [];
    const change = _.debounce(v => emissions.push(v), 500);
    change(i); change(id); change.flush(); change(null); change.cancel();
    return emissions;
  });
}
console.log(count, 'app and current comparisons across all 24 helpers passed');
