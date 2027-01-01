'use strict';

exports.decode = require('./lib/decode').decode;
exports.verify = require('./lib/verify');
exports.sign = require('./lib/sign');
exports.JsonWebTokenError = require('./lib/JsonWebTokenError');
exports.TokenExpiredError = require('./lib/TokenExpiredError');
exports.NotBeforeError = require('./lib/NotBeforeError');
