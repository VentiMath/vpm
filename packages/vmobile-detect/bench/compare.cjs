'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const fixture = '../../scripts/perfect-scrollbar-conformance/';
const upstream = require.resolve('mobile-detect', { paths: [path.resolve(root, fixture)] });
const profiles = [
  ['Desktop', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36', false],
  ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1', true],
  ['Android tablet', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/130.0 Safari/537.36', true],
  ['Feature phone', 'ALCATEL_3020D/1.0 ObigoInternetBrowser/Q03C', true],
];
require('../../../scripts/bench-process.cjs').run({
  root, upstream, vpm: root,
  files: ['index.js', 'package.json', 'bench/compare.cjs', fixture + 'package-lock.json'],
  cases: profiles.map(([name, ua, expected]) => ({
    name,
    make(file) {
      const Detect = require(file);
      return () => Boolean(new Detect(ua).mobile());
    },
    validate(actual) { assert.equal(actual, expected); },
  })),
}).catch(error => { console.error(error); process.exitCode = 1; });
