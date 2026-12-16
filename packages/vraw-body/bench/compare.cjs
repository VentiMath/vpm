'use strict';
const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const path = require('node:path');
const iconv = require('viconv-lite');
const upstream = require.resolve('../test/upstream.cjs');
const root = path.resolve(__dirname, '..');
const single = [Buffer.alloc(1024, 97)];
const binary = Array.from({ length: 64 }, () => Buffer.alloc(1024, 97));
const utf8 = Array.from({ length: 16 }, () => Buffer.from('café 💩 '.repeat(100)));
const cases = [
  ['Buffer 1 KiB / promise', single, undefined, false],
  ['Buffer 1 KiB / callback', single, undefined, true],
  ['Buffer 1 KiB / callback + bounds', single, { length: '1024', limit: 102400 }, true],
  ['Buffer 64 KiB / one chunk', [Buffer.alloc(65536, 97)], { length: 65536, limit: '128kb' }, false],
  ['Buffer 64 KiB / 64 chunks', binary, { length: 65536, limit: '128kb' }, false],
  ['UTF-8 1 KiB', single, { encoding: true, limit: '100kb' }, false],
  ['UTF-8 1 KiB / callback + bounds', single, { encoding: true, length: '1024', limit: 102400 }, true],
  ['UTF-8 16 chunks', utf8, { encoding: true, limit: '100kb' }, false],
  ['Shift-JIS 8 KiB', [iconv.encode('日本'.repeat(2048), 'shiftjis')], 'shiftjis', false],
];
function read(implementation, chunks, options, callback) {
  const stream = new PassThrough();
  const result = callback ? new Promise((resolve, reject) => implementation(stream, options, (error, value) => error ? reject(error) : resolve(value))) : implementation(stream, options);
  for (const chunk of chunks) stream.write(chunk);
  stream.end();
  return result;
}

require('../../../scripts/bench-process.cjs').run({
  root, upstream, vpm: root,
  files: ['index.js', 'package.json', 'bench/compare.cjs', 'test/upstream.cjs', 'test/fixtures',
    '../viconv-lite/index.js', '../viconv-lite/lib', '../viconv-lite/encodings', '../viconv-lite/test/fixtures',
    '../viconv-lite/test/upstream.cjs', '../vbytes/index.js', '../vbytes/test/fixtures/bytes-3.1.2.cjs',
    '../vhttp-errors/index.js', '../vhttp-errors/test/fixtures', '../vhttp-errors/test/upstream.cjs', '../vstatuses/index.js'],
  cases: cases.map(([name, chunks, options, callback]) => {
    let reference;
    return {
      name, async: true,
      async make(file) {
        const reader = require(file);
        reference = await read(require(upstream), chunks, options, callback);
        return () => read(reader, chunks, options, callback);
      },
      validate(value) { assert.deepEqual(value, reference); },
    };
  }),
}).catch(error => { console.error(error); process.exitCode = 1; });
