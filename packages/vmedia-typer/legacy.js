'use strict';
// Explicit 1.x caller adapter: outer ASCII spaces and null suffix are accepted.
const core = require('./names.cjs');
exports.test = value => core.valid(value, true);
exports.parse = value => core.parse(value, true);
exports.format = value => core.format(value, true);
Object.freeze(exports);
