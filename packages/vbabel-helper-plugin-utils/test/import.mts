import {
  declare,
  declarePreset,
  type PluginAPI,
} from "vbabel-helper-plugin-utils";
const build = declare((api: PluginAPI, options: { name?: string }) => {
  api.assertVersion(7);
  return { name: options.name ?? "example" };
});
const name: string = build({ version: "7.29.0" }, { name: "app" }).name;
const result: number = declarePreset(() => 42)({ version: "7.29.0" });
// @ts-expect-error name must be a string
build({ version: "7.29.0" }, { name: false });
