import syntax = require("vbabel-plugin-syntax-flow");
const api = { version: "7.29.0", assertVersion() {} };
const plugin = syntax.default(api, { all: true });
plugin.manipulateOptions({}, { plugins: ["jsx"] });
// @ts-expect-error all is a boolean
syntax.default(api, { all: 1 });
