'use strict';
function times(count, fn = i => i) {
  const length = Math.trunc(count);
  if (!(length > 0 && length <= 0xffffffff)) return [];
  const result = [];
  for (let i = 0; i < length; i++) result.push(fn(i));
  return result;
}
function helpers(count) {
  if (typeof count !== 'number') throw new TypeError('Only the numeric times wrapper is supported');
  return { times: fn => times(count, fn) };
}
module.exports = Object.assign(helpers, {
  times,
  ...require('./collections.cjs'),
  ...require('./objects.cjs'),
  ...require('./text.cjs'),
  isEqual: require('./isEqual.cjs'),
  debounce: require('./debounce.cjs')
});
