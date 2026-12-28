"use strict";

const { declare } = require("vbabel-helper-plugin-utils");

function enableJSX(_options, parser) {
  const flags = parser.plugins;
  // TypeScript chooses its own grammar. Keep user-supplied tuple options intact.
  for (let i = 0; i < flags.length; i++) {
    const item = flags[i];
    const name = typeof item === "string" ? item : item[0];
    if (name === "jsx" || name === "typescript") return;
  }
  flags.push("jsx");
}
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = declare((api) => {
  api.assertVersion("^7.0.0-0 || ^8.0.0-0");
  return { name: "syntax-jsx", manipulateOptions: enableJSX };
});
