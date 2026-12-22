"use strict";
function numeric(input) {
  switch (typeof input) {
    case "number":
      return Number.isFinite(input);
    case "string":
      return input.trim().length > 0 && Number.isFinite(Number(input));
    default:
      return false;
  }
}
module.exports = numeric;
