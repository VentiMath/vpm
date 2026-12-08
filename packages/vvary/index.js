"use strict";
const core = require('./fields.cjs');
exports.parse = core.parse;
exports.format = core.format;
exports.append = (header, fields) => core.append(header, fields, false);
exports.vary = (res, fields) => core.vary(res, fields, false);
Object.freeze(module.exports);
