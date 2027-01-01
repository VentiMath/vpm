import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import qs, { parse, stringify } from 'vqs';

assert.equal(createRequire(import.meta.url)('vqs'), qs);
const text = JSON.stringify({ title: 'a+b & π', layout: ['left', 'right'] });
const params = stringify({ defaultSettings: text, strictNullHandling: true });
const options = { ignoreQueryPrefix: true };
assert.equal(parse('?' + params, options).defaultSettings, text);
assert.deepEqual(parse(params + '&defaultSettings=second').defaultSettings, [
  text,
  'second',
]);
assert.deepEqual(parse('nested[tags][]=1&nested[tags][]=2'), {
  nested: { tags: ['1', '2'] },
});
