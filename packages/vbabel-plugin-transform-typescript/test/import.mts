import plugin, { type Options } from "vbabel-plugin-transform-typescript";
const options: Options = {
  jsxPragma: "h",
  jsxPragmaFrag: "Fragment",
  isTSX: true,
  disallowAmbiguousJSXLike: false,
};
const transform = plugin(
  { version: "7.29.0", types: {}, assertVersion() {} },
  options,
);
const name: "transform-typescript" = transform.name;
// @ts-expect-error Babel must supply the type builders
plugin({ version: "7.29.0", assertVersion() {} });
