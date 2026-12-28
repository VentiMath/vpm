import typescript, {
  type TypeScriptOptions,
  type TypeScriptPlugin,
} from "vbabel-plugin-syntax-typescript";
const options: TypeScriptOptions = {
  dts: false,
  disallowAmbiguousJSXLike: true,
};
const plugin: TypeScriptPlugin = typescript(
  { version: "7.29.0", assertVersion() {} },
  options,
);
plugin.manipulateOptions({}, { plugins: [["flow", {}]] });
// @ts-expect-error parser needs a mutable plugin list
plugin.manipulateOptions({}, {});
