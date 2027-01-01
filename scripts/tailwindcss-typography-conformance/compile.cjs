"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const { compile } = require("tailwindcss");
const fields = [
  "prose",
  "prose-sm",
  "dark:prose-invert",
  "max-w-none",
  "max-w-6xl",
  "flex",
  "flex-col",
  "not-prose",
];
const css =
  '@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/preflight.css" layer(base);\n@import "tailwindcss/utilities.css" layer(utilities);\n@custom-variant dark (&:where(.dark, .dark *));\n@plugin "test-plugin";';
const sheets = new Map();
for (const name of ["theme", "preflight", "utilities"]) {
  const id = "tailwindcss/" + name + ".css",
    file = require.resolve(id);
  sheets.set(id, {
    content: fs.readFileSync(file, "utf8"),
    base: path.dirname(file),
    path: file,
  });
}
function plugin(line) {
  if (line !== "vpm") return require(line);
  if (process.env.VPM_TYPOGRAPHY_INSTALL)
    return createRequire(
      path.resolve(process.env.VPM_TYPOGRAPHY_INSTALL, "package.json"),
    )("vtailwindcss-typography");
  return require("../../packages/vtailwindcss-typography");
}
function compiler(line) {
  const module = plugin(line);
  return () =>
    compile(css, {
      base: __dirname,
      loadStylesheet: async (id) => sheets.get(id),
      loadModule: async (id) => {
        if (id !== "test-plugin") throw Error(id);
        return { module, base: __dirname };
      },
    });
}
module.exports = { compiler, fields };
