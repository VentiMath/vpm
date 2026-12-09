'use strict';
const assert = require('node:assert/strict');
module.exports = (file, text) => {
  const replace = (from, to) => {
    assert(text.includes(from), 'Missing documented adaptation in ' + file);
    text = text.replace(from, to);
  };
  if (file === 'create.spec.ts')
    replace('/Invalid type: invalid;type/', '/Invalid type/');
  if (file === 'format.spec.ts') {
    // Existing VPM invariant: an explicit extended value wins over an automatically
    // generated duplicate. Both insertion orders are tested upstream and here.
    replace(
      "\"attachment; filename*=UTF-8''%E2%82%AC%20rates.pdf; filename*=UTF-8''explicit.pdf\"",
      '"attachment; filename*=UTF-8\'\'explicit.pdf"',
    );
    replace(
      "\"attachment; filename*=UTF-8''explicit.pdf; filename*=UTF-8''%E2%82%AC%20rates.pdf\"",
      '"attachment; filename*=UTF-8\'\'explicit.pdf"',
    );
    // VPM rejects case-insensitive duplicates instead of emitting ambiguous fields.
    const from = `      assert.strictEqual(
        format(
          {
            type: 'attachment',
            parameters: { filename: 'first', FILENAME: 'second' },
          },
          options,
        ),
        expected,
      );`;
    replace(
      from,
      `      assert.throws(() => format({ type: 'attachment', parameters: { filename: 'first', FILENAME: 'second' } }, options), /duplicate/);`,
    );
  }
  return text;
};
