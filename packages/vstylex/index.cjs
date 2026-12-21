"use strict";
const { styleq } = require("vstyleq");

function props(...styles) {
  const [className, style, source] = styleq(...styles);
  const result = {};
  if (className) result.className = className;
  if (style) result.style = style;
  if (source) result["data-style-src"] = source;
  return result;
}

function attrs(...styles) {
  const [classes, style, source] = styleq(...styles);
  const result = {};
  if (classes) result.class = classes;
  if (style) {
    const declarations = [];
    for (const key of Object.keys(style)) {
      // CSS variable names are case-sensitive, even in HTML.
      const property = key.startsWith("--")
        ? key
        : key.replace(/[A-Z]/g, "-$&").toLowerCase();
      declarations.push(property + ":" + style[key]);
    }
    result.style = declarations.join(";");
  }
  if (source) result["data-style-src"] = source;
  return result;
}

// Astryx references this macro in its declaration files. A call in a
// runtime bundle means the source was not compiled.
function defineMarker() {
  throw new Error(
    "Compile stylex.defineMarker with the StyleX compiler before running this module.",
  );
}
module.exports = { props, attrs, defineMarker };
