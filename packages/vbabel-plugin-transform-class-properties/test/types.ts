import factory = require("vbabel-plugin-transform-class-properties");
declare const host: factory.TransformAPI;
const plugin = factory.default(host, { loose: true });
const name: "transform-class-properties" = plugin.name;
plugin.manipulateOptions({}, { plugins: [["typescript", { isTSX: true }]] });
plugin.pre(new Map());
// @ts-expect-error loose must be boolean
factory.default(host, { loose: "false" });
