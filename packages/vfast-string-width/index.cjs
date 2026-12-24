"use strict";
const measure = require("vfast-string-truncated-width");
const unlimited = Object.freeze({});

function columns(text, options) {
  return measure(text, unlimited, options).width;
}
module.exports = columns;
