'use strict';

const middleware = require('../read');

module.exports = function text(options) {
  return middleware('text', 'text/plain', options);
};
