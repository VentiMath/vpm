"use strict";
const core = require('./fields.cjs');
module.exports = function vary(res, fields) { core.vary(res, fields, true); };
module.exports.append = (header, fields) => core.append(header, fields, true);
Object.freeze(module.exports);
