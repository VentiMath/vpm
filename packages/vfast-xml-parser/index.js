'use strict';
exports.XMLParser = require('./lib/parser.js');
exports.XMLValidator = {validate: require('./lib/validator.js').validate};
exports.XMLBuilder = require('vfast-xml-builder');
