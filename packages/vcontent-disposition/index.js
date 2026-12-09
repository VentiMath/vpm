"use strict";
const headers = require('./headers.cjs');
exports.create = headers.create;
exports.parse = headers.parse;
exports.format = headers.format;
exports.encodeExtended = headers.encodeExtended;
exports.decodeExtended = headers.decodeExtended;
Object.freeze(module.exports);
