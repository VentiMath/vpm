import format, {
  plugins,
  DEFAULT_OPTIONS,
  type Config,
  type OptionsReceived,
} from "vpretty-format";
const options: OptionsReceived = {
  plugins: [plugins.DOMElement],
  maxDepth: DEFAULT_OPTIONS.maxDepth,
};
const result: string = format("value", options);
// @ts-expect-error not a markup theme slot
format([], { theme: { keyword: "red" } });
