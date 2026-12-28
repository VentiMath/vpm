import ts = require("vbabel-plugin-syntax-typescript");
const api = { version: "7.29.0", assertVersion() {} };
const plugin = ts.default(api, { isTSX: true }, "/src");
const name: "syntax-typescript" = plugin.name;
plugin.manipulateOptions({}, { plugins: ["typescript"] });
// @ts-expect-error requires boolean
ts.default(api, { dts: 1 });
// @ts-expect-error these are parser options, not transform options
ts.default(api, { allowNamespaces: true });
