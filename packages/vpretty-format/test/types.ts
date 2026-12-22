import pretty = require("vpretty-format");
const custom: pretty.NewPlugin = {
  test(value) {
    return typeof value === "number";
  },
  serialize(value, c, pad, depth, refs, printer) {
    return printer(String(value), c, pad, depth, refs);
  },
};
const options: pretty.OptionsReceived = {
  theme: { tag: "blue" },
  plugins: [custom, pretty.plugins.DOMCollection],
};
const text: string = pretty.format([1], options);
// @ts-expect-error requires a serializer
const broken: pretty.Plugin = { test: () => true };
