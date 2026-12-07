'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const core = require('./names.cjs');
exports.test = value => core.valid(value, false);
exports.parse = value => core.parse(value, false);
exports.format = value => core.format(value, false);
Object.freeze(exports);
