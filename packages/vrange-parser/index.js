"use strict";
const core = require('./ranges.cjs');
exports.parse = (size, text) => core.scan(size, text, false);
exports.format = core.format;
exports.combineRanges = core.combineRanges;
Object.freeze(module.exports);
