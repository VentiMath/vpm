'use strict';
const {encodeUrl} = require('./index.js');
// The encodeurl 2 caller contract includes String conversion.
module.exports = function encodeUrlLegacy(value) { return encodeUrl(String(value)); };
