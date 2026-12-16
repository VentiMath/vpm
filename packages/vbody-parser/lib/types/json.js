'use strict';

const middleware = require('../read');

function utf(charset) { return charset.startsWith('utf-'); }

module.exports = function json(options) {
  const { strict, reviver } = options ?? {};
  function parse(text) {
    if (text === '') return {};
    if (strict !== false && text[0] !== '{' && text[0] !== '[') {
      const first = text.search(/[^\t\n\r ]/);
      // Let JSON.parse diagnose whitespace-only input. Reject scalar roots
      // before a reviver can run, without echoing request text in the message.
      if (first !== -1 && text[first] !== '{' && text[first] !== '[') {
        throw new SyntaxError('JSON body must be an object or array');
      }
    }
    return JSON.parse(text, reviver);
  }
  return middleware('json', 'application/json', options, parse, utf);
};
