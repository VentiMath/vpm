import entry = require("vbabel-preset-typescript");
declare const host: entry.PresetAPI;
const result: entry.Preset = entry.default(host, {
  allowDeclareFields: true,
  rewriteImportExtensions: true,
});
const mode: "module" | "unambiguous" | undefined =
  result.overrides[0].sourceType;
// @ts-expect-error isTSX is boolean
entry.default(host, { isTSX: "yes" });
