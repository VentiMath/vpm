'use strict';
const assert = require('node:assert/strict'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const upstream = path.resolve(__dirname, '../../../scripts/mime-types-conformance/node_modules/mime-types');
const control = require(upstream);
const cases = [
  ['bare extension', 'lookup', ['html', 'json', 'js', 'css', 'png', 'wasm']],
  ['dotted extension', 'lookup', ['.HTML', '.json', '.css', '.png']],
  ['file path', 'lookup', ['/static/assets/index.html', '/a/b/file.json', '/a/file.png', '/unknown.ext']],
  ['header from extension', 'contentType', ['html', 'json', 'js', 'css', 'png', 'wasm']],
  ['header from type', 'contentType', ['text/html', 'application/json', 'text/javascript', 'image/png']],
  ['parameterized header', 'contentType', ['text/html; foo=bar', 'text/plain; charset=ascii', 'text/html; note="one; two"']],
  ['default charset', 'charset', ['text/html', 'application/json', 'image/png', 'TEXT/HTML']],
  ['default extension', 'extension', ['text/html', 'application/json', 'image/png', 'TEXT/HTML']],
].map(([name, method, values]) => {
  const expected = values.map(value => control[method](value));
  return {
    name,
    make(file) {
      const fn = require(file)[method];
      for (let i = 0; i < values.length; i++) assert.equal(fn(values[i]), expected[i]);
      let index = 0;
      return () => fn(values[index++ % values.length]);
    },
    validate(value) { assert(expected.includes(value)); },
  };
});
require('../../../scripts/bench-process.cjs').run({
  root, upstream, vpm: root, cases,
  files: ['index.js','catalog.cjs','header.cjs','package.json','bench/compare.cjs',
    '../vmime-db/index.js','../vmime-db/db.json',
    'test/fixtures/mime-types-3.0.2/index.js','test/fixtures/mime-types-3.0.2/mimeScore.js',
    '../../scripts/mime-types-conformance/package-lock.json'],
}).catch(error => { console.error(error); process.exitCode = 1; });
