'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const workloads = require('./workloads.cjs');
const root = path.resolve(__dirname, '..');
const fixture = 'test/fixtures/depd-2.0.0.cjs';

// A benchmark worker has its own process. Capture output without timing
// terminal I/O. Keep the most recent event or write observable to the runner.
let last;
const receive = event => { last = event; };
const original = process.stderr.write;
function scenario(name, mode, channel) {
  return {
    name,
    make(file) {
      last = undefined;
      process.removeListener('deprecation', receive);
      process.stderr.write = original;
      process.noDeprecation = channel === 'ignore';
      process.traceDeprecation = channel === 'trace';
      process.env.NO_DEPRECATION = '';
      process.env.TRACE_DEPRECATION = '';
      if (channel === 'event') process.on('deprecation', receive);
      if (channel === 'plain' || channel === 'trace') {
        Object.defineProperty(process.stderr, 'isTTY', { configurable: true, value: false });
        process.stderr.write = line => { last = line; return true; };
      }
      const run = workloads(require(file), mode);
      return () => { const result = run(41); return result; };
    },
    validate(result) {
      if (mode === 'factory' || mode === 'wrap function') assert.equal(typeof result, 'function');
      else if (mode === 'wrap property') assert.equal(typeof Object.getOwnPropertyDescriptor(result, 'value').get, 'function');
      else if (mode === 'function') assert.equal(result, 42);
      else if (mode === 'get') assert.equal(result, 1);
      else if (mode === 'set') assert.equal(result, 41);
      else assert.equal(result, undefined);
      if (channel === 'event') {
        assert.equal(last.namespace, 'bench');
        assert.equal(last.message, 'use next');
      } else if (channel === 'plain') assert.match(last, /bench deprecated use next at /);
      else if (channel === 'trace') assert.match(last, /bench deprecated use next\n    at /);
      else assert.equal(last, undefined);
    },
  };
}

const cases = [
  scenario('factory', 'factory'),
  scenario('wrap function', 'wrap function', 'ignore'),
  scenario('wrap property', 'wrap property', 'ignore'),
  scenario('suppressed direct', 'direct', 'ignore'),
  scenario('suppressed function', 'function', 'ignore'),
  scenario('suppressed get', 'get', 'ignore'),
  scenario('suppressed set', 'set', 'ignore'),
  scenario('repeat direct', 'direct', 'event'),
  scenario('repeat function', 'function', 'event'),
  scenario('repeat get', 'get', 'event'),
  scenario('factory + first event', 'first', 'event'),
  scenario('factory + first stderr', 'first', 'plain'),
  scenario('factory + first trace', 'first', 'trace'),
];

require('../../../scripts/bench-process.cjs').run({
  root, upstream: path.resolve(root, fixture), vpm: root, cases,
  files: ['index.js', 'validate.cjs', 'package.json', 'bench/compare.cjs', 'bench/workloads.cjs', fixture],
}).catch(error => { process.stderr.write = original; console.error(error); process.exitCode = 1; });
