"use strict";
const path = require("node:path");

// Keep the caller's spelling, including any symlinks, for every visit.
function parent(folder) {
  const next = path.dirname(folder);
  return next === folder ? undefined : next;
}
function match(folder, answer) {
  if (typeof answer !== "string")
    throw new TypeError(
      "Expected a file name or directory. Use vescalade for asynchronous callbacks.",
    );
  return path.resolve(folder, answer);
}

module.exports = { parent, match };
