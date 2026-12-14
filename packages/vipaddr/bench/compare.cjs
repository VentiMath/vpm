'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const fixture = 'test/fixtures/ipaddr-2.5.0.cjs';
const v4 = '198.51.100.7';
const v6 = '2001:db8:12::beef';
const mapped = '::ffff:' + v4;

function task(name, setup, expected, read = value => value) {
  return {
    name,
    make: file => setup(require(file)),
    validate(value) { assert.deepEqual(read(value), expected); },
  };
}
const text = address => address.toString();
const cases = [
  task('parse IPv4', ip => () => ip.parse(v4), v4, text),
  task('parse IPv6', ip => () => ip.parse(v6), v6, text),
  task('mapped to IPv4', ip => () => ip.process(mapped), v4, text),
  task('validate IPv4', ip => () => ip.isValid(v4), true),
  task('validate IPv6', ip => () => ip.isValid(v6), true),
  task('IPv4 CIDR', ip => () => ip.parseCIDR('192.168.0.0/16'), '192.168.0.0/16', text),
  task('IPv6 match', ip => {
    const host = ip.parse(v6), cidr = ip.parseCIDR('2001:db8::/41');
    return () => host.match(cidr);
  }, true),
  task('IPv6 format', ip => {
    const address = ip.parse(v6);
    return () => address.toString();
  }, v6),
  task('IPv4 classification', ip => {
    const address = ip.parse('192.168.1.7');
    return () => address.range();
  }, 'private'),
];
require('../../../scripts/bench-process.cjs').run({
  root, upstream: path.resolve(root, fixture), vpm: root, cases,
  files: ['index.js', 'package.json', 'lib/parse.js', 'lib/ranges.json', 'bench/compare.cjs', fixture],
}).catch(error => { console.error(error); process.exitCode = 1; });
