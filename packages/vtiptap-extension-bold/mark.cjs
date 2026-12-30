"use strict";
const emphasis = require("./emphasis.cjs");

// Use the editor's discrete weight range when consuming inline styles.
// CSS normal on a legacy <b> often comes from unformatted pasted text.
function parseHTML() {
  return [
    { tag: "strong" },
    {
      tag: "b",
      getAttrs: (element) =>
        element.style.fontWeight === "normal" ? false : null,
    },
    {
      style: "font-weight=400",
      clearMark: (mark) => mark.type.name === this.name,
    },
    {
      style: "font-weight",
      getAttrs: (weight) =>
        /^(?:bold(?:er)?|[5-9]\d{2})$/.test(weight) ? null : false,
    },
  ];
}
module.exports = emphasis("Bold", "strong", 2, parseHTML);
