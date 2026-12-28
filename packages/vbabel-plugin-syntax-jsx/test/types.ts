import jsx = require("vbabel-plugin-syntax-jsx");
const plugin = jsx.default(
  { version: "7.29.0", assertVersion() {} },
  {},
  "/src",
);
const name: "syntax-jsx" = plugin.name;
plugin.manipulateOptions({}, { plugins: ["typescript"] });
// @ts-expect-error requires Babel API
jsx.default();
