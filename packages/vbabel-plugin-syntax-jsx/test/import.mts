import jsx, { type JSXPlugin } from "vbabel-plugin-syntax-jsx";
const plugin: JSXPlugin = jsx({ version: "7.29.0", assertVersion() {} });
plugin.manipulateOptions({}, { plugins: [["flow", {}]] });
// @ts-expect-error parser needs a mutable plugin list
plugin.manipulateOptions({}, {});
