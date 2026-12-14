'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const fixture = 'test/fixtures/bytes-3.1.2.cjs';

function measure(name, values, expected, options) {
  let position;
  return {
    name,
    make(file) {
      const bytes = require(file);
      position = -1;
      // Use the same mix and confirm every output before timing either target.
      const run = name.startsWith('parse ')
        ? bytes.parse : value => bytes.format(value, options);
      assert.deepEqual(values.map(value => run(value)), expected);
      return () => {
        position = (position + 1) % values.length;
        return run(values[position]);
      };
    },
    validate(value) { assert.equal(value, expected[position]); },
  };
}

const sizes = [0, 1024, 1234567, -1234567];
const cases = [
  measure('parse numeric', sizes, sizes),
  measure('parse bare integers', ['0', '102400', '10485760', '5242880'], [0, 102400, 10485760, 5242880]),
  measure('parse body limits', ['100kb', '1mb', '10mb', '5MB'], [102400, 1048576, 10485760, 5242880]),
  measure('parse decimal units', ['1.5kb', '2.25mb', '-1.125gb', '0.75 KB'], [1536, 2359296, -1207959552, 768]),
  measure('parse decimal PB', ['1.5pb', '2.25pb'], [1.5 * 2 ** 50, 2.25 * 2 ** 50]),
  measure('format defaults', sizes, ['0B', '1KB', '1.18MB', '-1.18MB']),
  measure('format fixed', sizes, ['0.0000B', '1.0000KB', '1.1774MB', '-1.1774MB'], { fixedDecimals: true, decimalPlaces: 4 }),
  measure('format unit', sizes, ['0 kb', '1 kb', '1205.63 kb', '-1205.63 kb'], { unit: 'kb', unitSeparator: ' ' }),
  measure('format grouping', sizes, ['0B', '1,024B', '1,234,567B', '-1,234,567B'], { unit: 'B', thousandsSeparator: ',' }),
];

require('../../../scripts/bench-process.cjs').run({
  root, upstream: path.resolve(root, fixture), vpm: root, cases,
  files: ['index.js', 'package.json', 'bench/compare.cjs', fixture],
}).catch(error => { console.error(error); process.exitCode = 1; });
