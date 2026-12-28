import preset, { type Options } from "vbabel-preset-typescript";
const options: Options = {
  allExtensions: true,
  isTSX: true,
  onlyRemoveTypeImports: true,
};
const rules = preset(
  { version: "7.29.0", assertVersion() {} },
  options,
).overrides;
rules[0].test?.test("view.tsx");
// @ts-expect-error JSX factory is a name
preset({ version: "7", assertVersion() {} }, { jsxPragma: 0 });
