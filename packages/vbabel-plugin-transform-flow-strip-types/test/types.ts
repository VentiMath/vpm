import plugin = require("vbabel-plugin-transform-flow-strip-types");
const api = { version: "7.29.0", assertVersion() {} };
const tr = plugin.default(api, { requireDirective: true });
const name: "transform-flow-strip-types" = tr.name;
// @ts-expect-error no TypeScript options
plugin.default(api, { isTSX: true });
