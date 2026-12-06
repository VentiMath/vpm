'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const corpus = require('./process-corpus.json');
const shapes = [
  ['short path', '/foo/bar'],
  ['path and query', '/foo/bar?user=tj&pet=fluffy'],
  ['2 KB path', '/segment'.repeat(256) + '?x=1'],
  ['absolute URL', 'https://example.com/foo?x=1'],
  ['fragment', '/foo/bar?x=1#part'],
];
const cases = shapes.map(([name, raw]) => ({
  name: 'first request / ' + name,
  make(file) { const parse = require(file); return () => { const request = {url: raw}; return {request, value: parse(request)}; }; },
  validate({request, value}) { assert.equal(request.url, raw); assert.deepEqual({...value}, corpus[raw]); },
}));
const raw = '/foo/bar?x=1', mounted = '/mount/foo/bar?x=1';
for (const mode of ['current', 'original', 'original fallback']) cases.push({
  name: 'cached / ' + mode,
  make(file) {
    const parse = require(file), request = {url: raw};
    if (mode === 'original') request.originalUrl = mounted;
    const fn = mode === 'current' ? parse : parse.original;
    fn(request);
    return () => fn(request);
  },
  validate(value) { assert.deepEqual({...value}, corpus[mode === 'original' ? mounted : raw]); },
});
cases.push({
  name: 'first request / current and original',
  make(file) { const parse = require(file); return () => { const request = {url: raw, originalUrl: mounted}; const current = parse(request); return {request, current, original: parse.original(request)}; }; },
  validate({request, current, original}) { assert.equal(request.url, raw); assert.deepEqual({...current}, corpus[raw]); assert.deepEqual({...original}, corpus[mounted]); },
}, {
  name: 'rewrite / current URL',
  make(file) { const parse = require(file), request = {url: raw}; let i = 0; parse(request); return () => { request.url = (i++ & 1) ? raw : mounted; return parse(request); }; },
  validate(value) { assert.deepEqual({...value}, corpus[value._raw]); },
});
require('../../../scripts/bench-process.cjs').run({root, upstream:path.join(root,'test/fixtures/parseurl-1.3.3.cjs'), vpm:path.join(root,'index.js'), cases, files:['index.js','package.json','bench/process.cjs','bench/process-corpus.json','test/fixtures/parseurl-1.3.3.cjs']}).catch(error => { console.error(error); process.exitCode = 1; });
