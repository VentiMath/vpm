import factory = require("vbabel-plugin-transform-private-methods");
declare const host: factory.TransformAPI;
const plugin = factory.default(host, { loose: true });
const name: "transform-private-methods" = plugin.name;
plugin.manipulateOptions({}, { plugins: [["typescript", { isTSX: true }]] });
plugin.pre(new Map());
// @ts-expect-error loose must be boolean
factory.default(host, { loose: "false" });
