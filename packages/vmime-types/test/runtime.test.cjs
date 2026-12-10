'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const entry = process.env.VPM_MIME_TYPES_ENTRY || path.resolve(__dirname, '..');
const mime = require(entry);

test('published control sources match their verified provenance', () => {
  for (const [file, digest] of Object.entries(require('../PROVENANCE.json').fixtures)) {
    assert.equal(createHash('sha256').update(fs.readFileSync(path.resolve(__dirname, '..', file))).digest('hex'), digest);
  }
});

test('native ESM and CommonJS share the immutable public API', async () => {
  const esm = await import(pathToFileURL(path.join(entry, 'index.js')).href);
  assert.equal(esm.default, mime);
  for (const name of ['lookup', 'charset', 'contentType', 'extension', 'types', 'extensions', 'charsets']) assert.equal(esm[name], mime[name]);
});

test('catalogue construction preserves preference, ties and independent ownership', () => {
  const build = require(path.join(entry, 'catalog.cjs'));
  const database = {
    'application/octet-stream': { extensions: ['shared', 'zero'] },
    'application/vnd.sample': { source: 'iana', extensions: ['shared'] },
    'application/sample': { source: 'apache', extensions: ['shared'] },
    'application/a': { source: 'iana', extensions: ['tie'] },
    'application/b': { source: 'iana', extensions: ['tie'] },
    'font/woff': { source: 'iana', extensions: ['woff'] },
    'application/font-woff': { source: 'iana', extensions: ['woff'] },
  };
  const first = build(database), second = build(database);
  assert.equal(first.types.shared, 'application/sample');
  assert.equal(first.types.zero, 'application/octet-stream');
  assert.equal(first.types.tie, 'application/b');
  assert.equal(first.types.woff, 'font/woff');
  assert.notEqual(first.types, second.types);
  database['application/b'].extensions.push('mutated');
  assert.deepEqual(first.extensions['application/b'], ['tie']);
  for (const table of [first.types, first.extensions, first.charsets, first.headers]) {
    assert.equal(Object.getPrototypeOf(table), null);
    assert(Object.isFrozen(table));
  }
});

test('every ASCII casing of charset is a parameter name, never quoted content', () => {
  for (let mask = 0; mask < 128; mask++) {
    const name = [...'charset'].map((c, i) => mask & (1 << i) ? c.toUpperCase() : c).join('');
    const known = 'TeXt/PlAiN; note="a; charset=wrong"; ' + name + '="utf-16"';
    assert.equal(mime.contentType(known), known);
    const quoted = 'text/plain; note="' + name + '=utf-16"';
    assert.equal(mime.contentType(quoted), quoted + '; charset=utf-8');
  }
});

test('large and malformed fields preserve recovery without shared scan state', () => {
  const long = 'text/plain;' + '; '.repeat(5000) + 'note="' + 'x;'.repeat(10000) + '"';
  assert.equal(mime.contentType(long), long + '; charset=utf-8');
  for (const value of ['text/plain; note="unterminated', 'text/plain; a="line\nbreak"', 'text/plain; a="nul\0"']) {
    assert.equal(mime.contentType(value), value + '; charset=utf-8');
    assert.equal(mime.contentType('text/html; CHARSET=ascii'), 'text/html; CHARSET=ascii');
  }
  assert.equal(mime.contentType('text/plain; note="charset'), 'text/plain; note="charset');
});
