'use strict';

const middleware = require('../read');

module.exports = function raw(options) {
  return middleware('raw', 'application/octet-stream', options);
};
