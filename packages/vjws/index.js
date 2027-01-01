'use strict';

const compact = require('./lib/core');
exports.ALGORITHMS = compact.names;
exports.sign = compact.sign;
exports.decode = compact.decode;
exports.verify = compact.verify;
exports.isValid = input => compact.read(input) !== null;

// Synchronous Firebase and Google clients never need the stream machinery.
exports.createSign = options => require('./lib/streams').signer(options);
exports.createVerify = options => require('./lib/streams').verifier(options);
