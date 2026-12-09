"use strict";
const cookies = require('./cookies.cjs');
exports.parse = cookies.parse;
exports.serialize = cookies.serialize;
exports.parseCookie = cookies.parseCookie;
exports.stringifyCookie = cookies.stringifyCookie;
exports.parseSetCookie = cookies.parseSetCookie;
exports.stringifySetCookie = cookies.stringifySetCookie;
Object.freeze(module.exports);
