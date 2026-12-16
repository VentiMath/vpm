'use strict';

module.exports = function bodyParser() {
  throw new Error('The bodyParser() generic has been split into individual middleware to use instead.');
};

module.exports.json = require('./lib/types/json');
module.exports.raw = require('./lib/types/raw');
module.exports.text = require('./lib/types/text');
module.exports.urlencoded = require('./lib/types/urlencoded');
