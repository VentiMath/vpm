"use strict";
const styles = require("vansi-styles");
const { DOMCollection, DOMElement } = require("./dom.cjs");
const { render } = require("./values.cjs");
const plugins = Object.freeze({ DOMCollection, DOMElement });
const theme = Object.freeze({
  comment: "gray",
  content: "reset",
  prop: "yellow",
  tag: "cyan",
  value: "green",
});
const DEFAULT_OPTIONS = Object.freeze({
  callToJSON: true,
  compareKeys: undefined,
  escapeRegex: false,
  escapeString: true,
  highlight: false,
  indent: 2,
  maxDepth: Infinity,
  maxWidth: Infinity,
  min: false,
  plugins: Object.freeze([]),
  printBasicPrototype: true,
  printFunctionName: true,
  theme,
});
const blank = Object.freeze({ open: "", close: "" });
function palette(highlight, overrides) {
  const colors = Object.create(null);
  for (const key of Object.keys(theme)) {
    const style = overrides?.[key] ?? theme[key];
    if (!highlight) colors[key] = blank;
    else if (
      Object.hasOwn(styles, style) &&
      typeof styles[style].open === "string"
    )
      colors[key] = styles[style];
    else
      throw Error(
        'pretty-format: Option "theme" has a key "' +
          key +
          '" whose value "' +
          style +
          '" is undefined in ansi-styles.',
      );
  }
  return colors;
}
function settings(options) {
  const opts = options ?? {};
  for (const name of Object.keys(opts))
    if (!Object.hasOwn(DEFAULT_OPTIONS, name))
      throw Error('pretty-format: Unknown option "' + name + '".');
  if (opts.min && opts.indent)
    throw Error(
      'pretty-format: Options "min" and "indent" cannot be used together.',
    );
  if (opts.theme === null)
    throw Error('pretty-format: Option "theme" must not be null.');
  const compact = opts.min ?? false;
  return {
    callToJSON: opts.callToJSON ?? true,
    colors: palette(opts.highlight, opts.theme),
    compareKeys: opts.compareKeys,
    escapeRegex: opts.escapeRegex ?? false,
    escapeString: opts.escapeString ?? true,
    indent: compact ? "" : " ".repeat(opts.indent ?? 2),
    maxDepth: opts.maxDepth ?? Infinity,
    maxWidth: opts.maxWidth ?? Infinity,
    min: compact,
    plugins: opts.plugins ?? DEFAULT_OPTIONS.plugins,
    printBasicPrototype: opts.printBasicPrototype ?? true,
    printFunctionName: opts.printFunctionName ?? true,
    spacingInner: compact ? " " : "\n",
    spacingOuter: compact ? "" : "\n",
  };
}
function format(value, options) {
  return render(value, settings(options), "", 0, []);
}
exports.format = format;
exports.default = format;
exports.DEFAULT_OPTIONS = DEFAULT_OPTIONS;
exports.plugins = plugins;
Object.defineProperty(exports, "__esModule", { value: true });
