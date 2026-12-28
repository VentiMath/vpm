import entry = require("vbabel-plugin-transform-optional-chaining");
const api = { version: "7.29.0", types: {}, assertVersion() {} };
const plugin = entry.default(api, { loose: true }, "/src");
const name: "transform-optional-chaining" = plugin.name;
plugin.manipulateOptions({}, { plugins: ["typescript"] });
// @ts-expect-error loose expects a boolean
entry.default(api, { loose: "yes" });
