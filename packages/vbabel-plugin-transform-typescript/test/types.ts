import plugin = require("vbabel-plugin-transform-typescript");
declare const host: plugin.TransformAPI;
const transform = plugin.default(host, {
  onlyRemoveTypeImports: true,
  allowDeclareFields: true,
});
const name: "transform-typescript" = transform.name;
transform
  .inherits(host, { isTSX: true })
  .manipulateOptions({}, { plugins: [] });
// @ts-expect-error import policy must be boolean
plugin.default(host, { onlyRemoveTypeImports: "always" });
