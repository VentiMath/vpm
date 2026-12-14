'use strict';
// Adapted from bytes 3.1.2, test/*.js (MIT). See ../PROVENANCE.json and ../LICENSE.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const vpm = require(process.env.VPM_BYTES_ENTRY || '..');
const control = require('./fixtures/bytes-3.1.2.cjs');

for (const [label, bytes] of [['bytes 3.1.2', control], ['vbytes', vpm]]) {
  describe(label, () => {
    describe('Test byte format function', function(){
      var pb = Math.pow(1024, 5);
      var tb = (1 << 30) * 1024,
        gb = 1 << 30,
        mb = 1 << 20,
        kb = 1 << 10;

      it('Handles invalid inputs according to the target contract', function(){
        assert.strictEqual(bytes.format(undefined), null);
        assert.strictEqual(bytes.format(null), null);
        assert.strictEqual(bytes.format(true), null);
        assert.strictEqual(bytes.format(false), null);
        assert.strictEqual(bytes.format(NaN), null);
        assert.strictEqual(bytes.format(Infinity), null);
        assert.strictEqual(bytes.format(''), null);
        assert.strictEqual(bytes.format('string'), null);
        assert.strictEqual(bytes.format(function(){}), null);
        assert.strictEqual(bytes.format({}), null);
      });

      it('Should convert numbers < 1024 to `bytes` string', function(){
        assert.equal(bytes.format(0).toLowerCase(), '0b');
        assert.equal(bytes.format(100).toLowerCase(), '100b');
        assert.equal(bytes.format(-100).toLowerCase(), '-100b');
      });

      it('Should convert numbers >= 1 024 to kb string', function(){
        assert.equal(bytes.format(kb).toLowerCase(), '1kb');
        assert.equal(bytes.format(-kb).toLowerCase(), '-1kb');
        assert.equal(bytes.format(2 * kb).toLowerCase(), '2kb');
      });

      it('Should convert numbers >= 1 048 576 to mb string', function(){
        assert.equal(bytes.format(mb).toLowerCase(), '1mb');
        assert.equal(bytes.format(-mb).toLowerCase(), '-1mb');
        assert.equal(bytes.format(2 * mb).toLowerCase(), '2mb');
      });

      it('Should convert numbers >= (1 << 30) to gb string', function(){
        assert.equal(bytes.format(gb).toLowerCase(), '1gb');
        assert.equal(bytes.format(-gb).toLowerCase(), '-1gb');
        assert.equal(bytes.format(2 * gb).toLowerCase(), '2gb');
      });

      it('Should convert numbers >= ((1 << 30) * 1024) to tb string', function(){
        assert.equal(bytes.format(tb).toLowerCase(), '1tb');
        assert.equal(bytes.format(-tb).toLowerCase(), '-1tb');
        assert.equal(bytes.format(2 * tb).toLowerCase(), '2tb');
      });

      it('Should convert numbers >= 1 125 899 906 842 624 to pb string', function(){
        assert.equal(bytes.format(pb).toLowerCase(), '1pb');
        assert.equal(bytes.format(-pb).toLowerCase(), '-1pb');
        assert.equal(bytes.format(2 * pb).toLowerCase(), '2pb');
      });

      it('Should return standard case', function(){
        assert.equal(bytes.format(10), '10B');
        assert.equal(bytes.format(kb), '1KB');
        assert.equal(bytes.format(mb), '1MB');
        assert.equal(bytes.format(gb), '1GB');
        assert.equal(bytes.format(tb), '1TB');
        assert.equal(bytes.format(pb), '1PB');
      });

      it('Should support custom thousands separator', function(){
        assert.equal(bytes.format(1000).toLowerCase(), '1000b');
        assert.equal(bytes.format(1000, {thousandsSeparator: ''}).toLowerCase(), '1000b');
        assert.equal(bytes.format(1000, {thousandsSeparator: null}).toLowerCase(), '1000b');
        assert.equal(bytes.format(1000, {thousandsSeparator: '.'}).toLowerCase(), '1.000b');
        assert.equal(bytes.format(1000, {thousandsSeparator: ','}).toLowerCase(), '1,000b');
        assert.equal(bytes.format(1000, {thousandsSeparator: ' '}).toLowerCase(), '1 000b');
        assert.equal(bytes.format(1005.1005 * kb, {decimalPlaces: 4, thousandsSeparator: '_'}).toLowerCase(), '1_005.1005kb');
      });

      it('Should support custom unit separator', function(){
        assert.equal(bytes.format(1024), '1KB');
        assert.equal(bytes.format(1024, {unitSeparator: ''}), '1KB');
        assert.equal(bytes.format(1024, {unitSeparator: null}), '1KB');
        assert.equal(bytes.format(1024, {unitSeparator: ' '}), '1 KB');
        assert.equal(bytes.format(1024, {unitSeparator: '\t'}), '1\tKB');
      });

      it('Should support custom number of decimal places', function(){
        assert.equal(bytes.format(kb - 1, {decimalPlaces: 0}).toLowerCase(), '1023b');
        assert.equal(bytes.format(kb, {decimalPlaces: 0}).toLowerCase(), '1kb');
        assert.equal(bytes.format(1.4 * kb, {decimalPlaces: 0}).toLowerCase(), '1kb');
        assert.equal(bytes.format(1.5 * kb, {decimalPlaces: 0}).toLowerCase(), '2kb');
        assert.equal(bytes.format(kb - 1, {decimalPlaces: 1}).toLowerCase(), '1023b');
        assert.equal(bytes.format(kb, {decimalPlaces: 1}).toLowerCase(), '1kb');
        assert.equal(bytes.format(1.04 * kb, {decimalPlaces: 1}).toLowerCase(), '1kb');
        assert.equal(bytes.format(1.05 * kb, {decimalPlaces: 1}).toLowerCase(), '1.1kb');
        assert.equal(bytes.format(1.1005 * kb, {decimalPlaces: 4}).toLowerCase(), '1.1005kb');
      });

      it('Should support fixed decimal places', function(){
        assert.equal(bytes.format(kb, {decimalPlaces: 3, fixedDecimals: true}).toLowerCase(), '1.000kb');
      });

      it('Should support floats', function(){
        assert.equal(bytes.format(1.2 * mb).toLowerCase(), '1.2mb');
        assert.equal(bytes.format(-1.2 * mb).toLowerCase(), '-1.2mb');
        assert.equal(bytes.format(1.2 * kb).toLowerCase(), '1.2kb');
      })

      it('Should support custom unit', function(){
        assert.equal(bytes.format(12 * mb, {unit: 'b'}).toLowerCase(), '12582912b');
        assert.equal(bytes.format(12 * mb, {unit: 'kb'}).toLowerCase(), '12288kb');
        assert.equal(bytes.format(12 * gb, {unit: 'mb'}).toLowerCase(), '12288mb');
        assert.equal(bytes.format(12 * tb, {unit: 'gb'}).toLowerCase(), '12288gb');
        assert.equal(bytes.format(12 * mb, {unit: ''}).toLowerCase(), '12mb');
        if (bytes === vpm) assert.throws(() => bytes.format(12 * mb, {unit: 'bb'}), TypeError);
        else assert.equal(bytes.format(12 * mb, {unit: 'bb'}).toLowerCase(), '12mb');
      })
    });
    describe('Test byte parse function', function(){
      it('Handles invalid inputs according to the target contract', function(){
        assert.strictEqual(bytes.parse(undefined), null);
        assert.strictEqual(bytes.parse(null), null);
        if (bytes === vpm) {
          for (const invalid of [true, false, function(){}, {}, 'foobar']) {
            assert.throws(() => bytes.parse(invalid), TypeError);
          }
          assert.throws(() => bytes.parse(NaN), RangeError);
          return;
        }
        assert.strictEqual(bytes.parse(true), null);
        assert.strictEqual(bytes.parse(false), null);
        assert.strictEqual(bytes.parse(NaN), null);
        assert.strictEqual(bytes.parse(function(){}), null);
        assert.strictEqual(bytes.parse({}), null);
        assert.strictEqual(bytes.parse('foobar'), null);
      });

      it('Should parse raw number', function(){
        assert.strictEqual(bytes.parse(0), 0);
        assert.strictEqual(bytes.parse(-1), -1);
        assert.strictEqual(bytes.parse(1), 1);
        assert.strictEqual(bytes.parse(10.5), 10.5);
      });

      it('Should parse KB', function(){
        assert.equal(bytes.parse('1kb'), 1 * Math.pow(1024, 1));
        assert.equal(bytes.parse('1KB'), 1 * Math.pow(1024, 1));
        assert.equal(bytes.parse('1Kb'), 1 * Math.pow(1024, 1));
        assert.equal(bytes.parse('1kB'), 1 * Math.pow(1024, 1));

        assert.equal(bytes.parse('0.5kb'), 0.5 * Math.pow(1024, 1));
        assert.equal(bytes.parse('0.5KB'), 0.5 * Math.pow(1024, 1));
        assert.equal(bytes.parse('0.5Kb'), 0.5 * Math.pow(1024, 1));
        assert.equal(bytes.parse('0.5kB'), 0.5 * Math.pow(1024, 1));

        assert.equal(bytes.parse('1.5kb'), 1.5 * Math.pow(1024, 1));
        assert.equal(bytes.parse('1.5KB'), 1.5 * Math.pow(1024, 1));
        assert.equal(bytes.parse('1.5Kb'), 1.5 * Math.pow(1024, 1));
        assert.equal(bytes.parse('1.5kB'), 1.5 * Math.pow(1024, 1));
      });

      it('Should parse MB', function(){
        assert.equal(bytes.parse('1mb'), 1 * Math.pow(1024, 2));
        assert.equal(bytes.parse('1MB'), 1 * Math.pow(1024, 2));
        assert.equal(bytes.parse('1Mb'), 1 * Math.pow(1024, 2));
        assert.equal(bytes.parse('1mB'), 1 * Math.pow(1024, 2));
      });

      it('Should parse GB', function(){
        assert.equal(bytes.parse('1gb'), 1 * Math.pow(1024, 3));
        assert.equal(bytes.parse('1GB'), 1 * Math.pow(1024, 3));
        assert.equal(bytes.parse('1Gb'), 1 * Math.pow(1024, 3));
        assert.equal(bytes.parse('1gB'), 1 * Math.pow(1024, 3));
      });

      it('Should parse TB', function(){
        assert.equal(bytes.parse('1tb'), 1 * Math.pow(1024, 4));
        assert.equal(bytes.parse('1TB'), 1 * Math.pow(1024, 4));
        assert.equal(bytes.parse('1Tb'), 1 * Math.pow(1024, 4));
        assert.equal(bytes.parse('1tB'), 1 * Math.pow(1024, 4));

        assert.equal(bytes.parse('0.5tb'), 0.5 * Math.pow(1024, 4));
        assert.equal(bytes.parse('0.5TB'), 0.5 * Math.pow(1024, 4));
        assert.equal(bytes.parse('0.5Tb'), 0.5 * Math.pow(1024, 4));
        assert.equal(bytes.parse('0.5tB'), 0.5 * Math.pow(1024, 4));

        assert.equal(bytes.parse('1.5tb'), 1.5 * Math.pow(1024, 4));
        assert.equal(bytes.parse('1.5TB'), 1.5 * Math.pow(1024, 4));
        assert.equal(bytes.parse('1.5Tb'), 1.5 * Math.pow(1024, 4));
        assert.equal(bytes.parse('1.5tB'), 1.5 * Math.pow(1024, 4));
      });

      it('Should parse PB', function(){
        assert.equal(bytes.parse('1pb'), 1 * Math.pow(1024, 5));
        assert.equal(bytes.parse('1PB'), 1 * Math.pow(1024, 5));
        assert.equal(bytes.parse('1Pb'), 1 * Math.pow(1024, 5));
        assert.equal(bytes.parse('1pB'), 1 * Math.pow(1024, 5));

        assert.equal(bytes.parse('0.5pb'), 0.5 * Math.pow(1024, 5));
        assert.equal(bytes.parse('0.5PB'), 0.5 * Math.pow(1024, 5));
        assert.equal(bytes.parse('0.5Pb'), 0.5 * Math.pow(1024, 5));
        assert.equal(bytes.parse('0.5pB'), 0.5 * Math.pow(1024, 5));

        assert.equal(bytes.parse('1.5pb'), 1.5 * Math.pow(1024, 5));
        assert.equal(bytes.parse('1.5PB'), 1.5 * Math.pow(1024, 5));
        assert.equal(bytes.parse('1.5Pb'), 1.5 * Math.pow(1024, 5));
        assert.equal(bytes.parse('1.5pB'), 1.5 * Math.pow(1024, 5));
      });

      it('Should assume bytes when no units', function(){
        assert.equal(bytes.parse('0'), 0);
        assert.equal(bytes.parse('-1'), -1);
        assert.equal(bytes.parse('1024'), 1024);
        if (bytes === vpm) assert.throws(() => bytes.parse('0x11'), TypeError);
        else assert.equal(bytes.parse('0x11'), 0);
      });

      it('Should accept negative values', function(){
        assert.equal(bytes.parse('-1'), -1);
        assert.equal(bytes.parse('-1024'), -1024);
        assert.equal(bytes.parse('-1.5TB'), -1.5 * Math.pow(1024, 4));
      });

      it('Should drop partial bytes', function(){
        assert.equal(bytes.parse('1.1b'), 1);
        assert.equal(bytes.parse('1.0001kb'), 1024);
      });

      it('Should allow whitespace', function(){
        assert.equal(bytes.parse('1 TB'), 1 * Math.pow(1024, 4));
      });
    });
    describe('Test constructor', function(){
      it('Expect a function', function(){
        assert.equal(typeof bytes, 'function');
      });

      it('Handles invalid inputs according to the target contract', function(){
        assert.strictEqual(bytes(undefined), null);
        assert.strictEqual(bytes(null), null);
        assert.strictEqual(bytes(true), null);
        assert.strictEqual(bytes(false), null);
        assert.strictEqual(bytes(NaN), null);
        assert.strictEqual(bytes(function(){}), null);
        assert.strictEqual(bytes({}), null);
        if (bytes === vpm) assert.throws(() => bytes('foobar'), TypeError);
        else assert.strictEqual(bytes('foobar'), null);
      });

      it('Should be able to parse a string into a number', function(){
        // This function is tested more accurately in another test suite
        assert.equal(bytes('1KB'), 1024);
      });

      it('Should convert a number into a string', function(){
        // This function is tested more accurately in another test suite
        assert.equal(bytes(1024), '1KB');
      });

      it('Should convert a number into a string with options', function(){
        // This function is tested more accurately in another test suite
        assert.equal(bytes(1000, {thousandsSeparator: ' '}), '1 000B');
      });
    });
  });
}
