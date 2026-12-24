"use strict";
// Keep interop properties off the shared Object.assign function.
function extend(...inputs) {
  return Object.assign(...inputs);
}
extend.__esModule = true;
extend.default = extend;
module.exports = extend;
