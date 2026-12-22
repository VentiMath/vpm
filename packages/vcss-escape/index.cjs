"use strict";
const escapeIdentifier = require("./escape.cjs");
// Keep the module usable when the host CSS namespace is read-only.
let css = globalThis.CSS;
if (css == null) {
  css = {};
  Reflect.set(globalThis, "CSS", css);
}
if (
  (typeof css === "object" || typeof css === "function") &&
  typeof css.escape !== "function"
) {
  Reflect.set(css, "escape", escapeIdentifier);
}
module.exports = escapeIdentifier;
