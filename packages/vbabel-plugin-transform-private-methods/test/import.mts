import plugin, { type Options } from "vbabel-plugin-transform-private-methods";
const options: Options = { loose: false };
const result = plugin(
  { version: "7.29.7", types: {}, assertVersion() {} },
  options,
);
result.manipulateOptions({}, { plugins: [] });
result.pre(new Map());
// @ts-expect-error Babel host has to supply its types
plugin({ version: "7.29.7", assertVersion() {} });
