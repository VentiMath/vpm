"use strict";
function isObject(candidate) {
  if (candidate === null || typeof candidate !== "object") return false;
  return !Array.isArray(candidate);
}
module.exports = isObject;
