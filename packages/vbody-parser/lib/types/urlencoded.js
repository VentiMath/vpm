'use strict';

const qs = require('vqs');
const httpError = require('vhttp-errors');
const middleware = require('../read');

function supported(charset) {
  return charset === 'utf-8' || charset === 'iso-8859-1';
}

function depthFor(value = 32) {
  if (!(Number(value) >= 0)) throw new TypeError('option depth must be a zero or a positive number');
  // qs treats false as flat, other non-numbers as its default depth,
  // and a fractional upper bound as one additional nesting level.
  if (value === false) return 0;
  return typeof value === 'number' ? Math.ceil(value) : 5;
}

module.exports = function urlencoded(options) {
  const input = options ?? {};
  const extended = Boolean(input.extended);
  const { parameterLimit = 1000, charsetSentinel, interpretNumericEntities } = input;
  const maximum = Math.floor(Number(parameterLimit));
  if (!(maximum > 0)) throw new TypeError('option parameterLimit must be a positive number');
  const policy = {
    allowPrototypes: true,
    strictDepth: true,
    depth: extended ? depthFor(input.depth) : 0,
    parameterLimit: maximum,
    charsetSentinel: charsetSentinel === true,
    interpretNumericEntities: interpretNumericEntities === true,
  };

  function parse(text, charset) {
    if (text === '') return {};
    // Count separators before parsing. Allocation and qs's array threshold
    // depend on the submitted fields, even with an unlimited parameter count.
    let fields = 1;
    for (let i = text.indexOf('&'); i !== -1; i = text.indexOf('&', i + 1)) {
      if (++fields > maximum) {
        throw httpError(413, 'too many parameters', { type: 'parameters.too.many' });
      }
    }
    try {
      return qs.parse(text, { ...policy, charset, arrayLimit: extended ? Math.max(100, fields) : fields });
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      throw httpError(400, 'The input exceeded the depth', { type: 'querystring.parse.rangeError' });
    }
  }
  return middleware('urlencoded', 'application/x-www-form-urlencoded', input, parse, supported);
};
