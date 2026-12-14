'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const loader = 'test/fixtures/load.cjs';
const upstream = path.resolve(root, loader);
const site = ['loopback', '10.0.0.0/8', '2001:db8:55::/48'];
const hundred = Array.from({ length: 100 }, (_, i) => '10.' + i + '.0.0/16');

function load(file) {
  return file === upstream ? require(file)() : require(file);
}
function compile(name, config, accepted, rejected) {
  return {
    name,
    make(file) {
      const proxy = load(file);
      return () => proxy.compile(config);
    },
    validate(fn) {
      assert.equal(fn(accepted), true);
      assert.equal(fn(rejected), false);
    },
  };
}
function lookup(name, config, host, expected) {
  return {
    name,
    make(file) {
      const trust = load(file).compile(config);
      return () => trust(host);
    },
    validate(result) { assert.equal(result, expected); },
  };
}
function select(name, header, expected) {
  const req = { socket: { remoteAddress: '127.0.0.1' }, headers: header ? { 'x-forwarded-for': header } : {} };
  return {
    name,
    make(file) {
      const proxy = load(file), trust = proxy.compile(site);
      return () => proxy(req, trust);
    },
    validate(result) { assert.equal(result, expected); },
  };
}

const cases = [
  compile('compile IPv4', '10.0.0.0/8', '10.0.1.2', '192.0.2.1'),
  compile('compile mixed', site, '::1', '192.0.2.1'),
  compile('compile 100 rules', hundred, '10.99.0.1', '10.100.0.1'),
  lookup('IPv4 hit', '10.0.0.0/8', '10.1.2.3', true),
  lookup('IPv6 hit', site, '2001:db8:55::f', true),
  lookup('mapped hit', site, '::ffff:10.1.2.3', true),
  lookup('100 rules last hit', hundred, '10.99.0.1', true),
  lookup('100 rules miss', hundred, '10.100.0.1', false),
  select('socket only', undefined, '127.0.0.1'),
  select('one forwarded hop', '198.51.100.7', '198.51.100.7'),
  select('mixed chain', '198.51.100.7, ::ffff:10.1.2.3, 2001:db8:55::1', '198.51.100.7'),
  select('untrusted middle', '198.51.100.7, 192.0.2.1, 10.0.0.1', '192.0.2.1'),
];

require('../../../scripts/bench-process.cjs').run({
  root, upstream, vpm: root, cases,
  files: ['index.js', 'package.json', 'bench/compare.cjs', loader, 'test/fixtures/proxy-addr-2.0.8.cjs',
    '../vipaddr/index.js', '../vipaddr/lib/parse.js', '../vipaddr/lib/ranges.json', '../vforwarded/index.js',
    '../vipaddr/test/fixtures/ipaddr-1.9.1.cjs', '../vforwarded/test/fixtures/forwarded-0.2.0.cjs'],
}).catch(error => { console.error(error); process.exitCode = 1; });
