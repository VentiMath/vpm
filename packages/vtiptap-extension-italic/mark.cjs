"use strict";
const emphasis = require("./emphasis.cjs");

function parseHTML() {
  return [
    { tag: "em" },
    {
      tag: "i",
      getAttrs: (element) =>
        element.style.fontStyle === "normal" ? false : null,
    },
    // An inner style reset must leave strong, links and other marks alone.
    {
      style: "font-style=normal",
      clearMark: (mark) => mark.type.name === this.name,
    },
    { style: "font-style=italic" },
  ];
}
module.exports = emphasis("Italic", "em", 1, parseHTML);
