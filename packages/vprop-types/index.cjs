"use strict";
// The sixth argument is the protocol marker used by React's validator API.
// Forward it unchanged so wrapped checkers can call other implementations.
const marker = "SECRET_DO_NOT_PASS_THIS_OR_YOU_WILL_BE_FIRED";
function guard(key) {
  if (key !== marker) {
    const error = new Error(
      "Use checkPropTypes() to validate component props.",
    );
    error.name = "Invariant Violation";
    throw error;
  }
}
const types = {};
if (process.env.NODE_ENV === "production") {
  // Keep declarations callable while allowing the validation module to drop
  // out of browser bundles.
  const ignore = () => {};
  function placeholder(props, name, owner, place, full, key) {
    guard(key);
  }
  placeholder.isRequired = placeholder;
  for (const key of [
    "any",
    "array",
    "bigint",
    "bool",
    "func",
    "node",
    "number",
    "object",
    "string",
    "symbol",
    "element",
    "elementType",
  ])
    types[key] = placeholder;
  for (const key of [
    "oneOf",
    "oneOfType",
    "arrayOf",
    "objectOf",
    "instanceOf",
    "shape",
    "exact",
  ])
    types[key] = () => placeholder;
  types.checkPropTypes = types.resetWarningCache = ignore;
} else Object.assign(types, require("./validate.cjs")(marker, guard));
types.checkPropTypes.resetWarningCache = types.resetWarningCache;
types.PropTypes = types;
module.exports = types;
