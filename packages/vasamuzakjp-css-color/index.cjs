"use strict";
const { tokenize, TokenType: T } = require("vcsstools-css-tokenizer");
const {
  parseComponentValue,
  parseListOfComponentValues,
} = require("vcsstools-css-parser-algorithms");
const { calc } = require("vcsstools-css-calc");
const { color, SyntaxFlag: F } = require("vcsstools-css-color-parser");
const { present } = require("vcsstools-css-color-parser/channels");
const { clip } = require("vcsstools-color-helpers");
const transparent = "rgba(0, 0, 0, 0)";
const specified = (options) => options.format === "specifiedValue";
const clean = (v) => v.type !== "whitespace" && v.type !== "comment";
const values = (css) => parseListOfComponentValues(tokenize({ css }));
const isComma = (x) => x.type === "token" && x.value[0] === T.Comma;
const callName = (n) =>
  n?.type === "function" ? n.getName().toLowerCase() : "";
function single(css) {
  const node = parseComponentValue(tokenize({ css }));
  if (node?.type === "function" && node.endToken[0] === T.EOF) return;
  return node;
}
// Only split between top-level components. Nested commas, quoted font names,
// URLs and escaped whitespace belong to the component that contains them.
function splitValue(value, options = {}) {
  if (Array.isArray(value)) return value.slice();
  if (options.preserveComment || options.delimiter)
    return splitComponents(value, options);
  // cssstyle edits the returned array while resolving shorthands.
  return cached("words", splitComponents, value, options).slice();
}
function splitComponents(value, options) {
  const sep =
    options.delimiter === "," || options.delimiter === "/"
      ? options.delimiter
      : " ";
  const chunks = [];
  let text = "",
    gap = false;
  for (const n of values(value.trim())) {
    if (n.type === "comment" && !options.preserveComment) continue;
    if (n.type === "whitespace") {
      gap = true;
      continue;
    }
    if (n.type === "token" && n.value[1] === sep) {
      chunks.push(text);
      text = "";
      gap = false;
      continue;
    }
    if (gap && text) {
      if (sep === " ") {
        chunks.push(text);
        text = "";
      } else text += " ";
    }
    text += String(n);
    gap = false;
  }
  chunks.push(text);
  return chunks;
}
function extractDashedIdent(value) {
  const names = new Set();
  for (const tok of tokenize({ css: value }))
    if (tok[0] === T.Ident && tok[4].value.startsWith("--"))
      names.add(tok[4].value);
  return [...names];
}
function lookup(dict, key) {
  if (!dict) return;
  const val = Object.hasOwn(dict, key) ? dict[key] : dict.callback;
  return typeof val === "function" ? val(key) : val;
}
function cssVar(value, options = {}) {
  if (!/var\(/i.test(value) || specified(options)) return value.trim();
  // Bound both recursion and expansion. Even acyclic properties can
  // duplicate the same long string at each level.
  let remaining = 262144,
    visits = 0;
  const active = new Set();
  function expand(text) {
    if (++visits > 1024 || active.size > 48 || text.length > remaining) return;
    remaining -= text.length;
    let out = "",
      cursor = 0;
    const list = tokenize({ css: text });
    for (let i = 0; i < list.length; i++) {
      const token = list[i];
      if (token[0] !== T.Function || token[4].value.toLowerCase() !== "var")
        continue;
      let end = i + 1,
        depth = 1,
        comma = 0;
      for (; end < list.length; end++) {
        const type = list[end][0];
        if (type === T.Function || type === T.OpenParen) depth++;
        if (type === T.CloseParen && --depth === 0) break;
        if (type === T.Comma && depth === 1 && !comma) comma = end;
      }
      if (depth !== 0) return;
      const first = list
        .slice(i + 1, comma || end)
        .filter((t) => t[0] !== T.Comment && t[0] !== T.Whitespace);
      if (
        first.length !== 1 ||
        first[0][0] !== T.Ident ||
        !first[0][4].value.startsWith("--")
      )
        return;
      const key = first[0][4].value;
      let replacement;
      if (!active.has(key)) {
        const raw = lookup(options.customProperty, key);
        if (typeof raw === "string") {
          active.add(key);
          replacement = expand(raw.trim());
          active.delete(key);
        }
      }
      if (replacement === undefined && comma)
        replacement = expand(
          text.slice(list[comma][3] + 1, list[end][2]).trim(),
        );
      if (replacement === undefined) return;
      out += text.slice(cursor, token[2]) + replacement;
      cursor = list[end][3] + 1;
      i = end;
    }
    return out + text.slice(cursor);
  }
  return expand(value.trim()) ?? "";
}
const pixels = new Map([
  ["px", 1],
  ["in", 96],
  ["cm", 96 / 2.54],
  ["mm", 96 / 25.4],
  ["q", 96 / 101.6],
  ["pt", 4 / 3],
  ["pc", 16],
]);
function resolveLengthInPixels(amount, unit, options = {}) {
  const name = unit?.toLowerCase();
  const ratio = pixels.get(name) ?? lookup(options.dimension, name);
  return typeof ratio === "number" ? Number(amount) * ratio : NaN;
}
function cssCalc(value, options = {}) {
  return cached("math", calculate, value, options);
}
function calculate(value, options) {
  let css = cssVar(value, options);
  if (!css || /var\(/i.test(css)) return css;
  if (options.dimension)
    css = tokenize({ css })
      .map((t) => {
        if (t[0] === T.Dimension) {
          const px = resolveLengthInPixels(t[4].value, t[4].unit, options);
          if (Number.isFinite(px)) return px + "px";
        }
        return t[1];
      })
      .join("");
  const reduced = calc(css, {
    toCanonicalUnits: true,
    calcWrapper: specified(options),
  });
  if (!specified(options) || !reduced.startsWith("calc(")) return reduced;
  const expr = single(reduced);
  if (callName(expr) !== "calc") return reduced;
  const terms = expr.value.filter(clean);
  if (terms.length === 1 && terms[0].type === "token") {
    const [kind, raw, , , info] = terms[0].value;
    if (kind === T.Number || kind === T.Dimension || kind === T.Percentage) {
      // Keep the tokenizer's escaped unit spelling, including exponent-like names.
      const suffix = raw.replace(/^[+-]?(?:\d*\.)?\d+(?:[eE][+-]?\d+)?/, "");
      const n = info.value;
      return (
        "calc(" +
        (Number.isInteger(n) ? n : Number(n.toPrecision(6))) +
        suffix +
        ")"
      );
    }
  }
  // Responsive aspect ratios often scale an unresolved difference. Fold
  // scalar products only. Reordering unresolved subtractions can flip signs.
  if (
    terms.length >= 3 &&
    terms.length % 2 === 1 &&
    terms[0].type === "simple-block" &&
    terms[0].startToken[0] === T.OpenParen
  ) {
    let factor = 1;
    for (let i = 1; i < terms.length; i += 2) {
      const op = String(terms[i]),
        n = terms[i + 1];
      if (
        (op !== "*" && op !== "/") ||
        n.type !== "token" ||
        n.value[0] !== T.Number
      )
        return reduced;
      const value = n.value[4].value;
      factor = op === "*" ? factor * value : factor / value;
    }
    if (Number.isFinite(factor))
      return "calc(" + factor + " * " + terms[0] + ")";
  }
  return reduced;
}
const clamp = (x) => Math.min(1, Math.max(0, x));
function round(value, digits = 3) {
  return Math.round(value * 10 ** digits) / 10 ** digits;
}
function opacity(c) {
  if (typeof c.alpha !== "number" || Number.isNaN(c.alpha)) return 0;
  if (c.colorNotation === "hex") {
    // Prefer the shortest CSS alpha that round trips to the same byte.
    const short = round(c.alpha, 2);
    if (Math.round(short * 255) === Math.round(c.alpha * 255)) return short;
  }
  return round(c.alpha);
}
function numberToHex(value) {
  const n = Math.round(value);
  if (!(n >= 0 && n <= 255))
    throw new RangeError("A color byte must be between 0 and 255");
  return n.toString(16).padStart(2, "0");
}
function toBytes(c) {
  let source = c;
  if (c.colorNotation === "hsl") {
    const [h, s, l] = c.channels;
    source = {
      ...c,
      channels: [h, 100 * clamp(s / 100), 100 * clamp(l / 100)],
    };
  }
  return clip(present(source, "srgb")).map((x) => Math.round(x * 255 + 1e-10));
}
function hex(c, include) {
  if (!c || (!include && c.alpha === 0)) return null;
  const bytes = toBytes(c);
  if (include && c.alpha < 1) bytes.push(c.alpha * 255);
  return "#" + bytes.map(numberToHex).join("");
}
function segments(list) {
  const groups = [[]];
  for (const item of list)
    if (isComma(item)) groups.push([]);
    else if (clean(item)) groups.at(-1).push(item);
  return groups;
}
function formatToken(n) {
  if (n.type !== "token") return String(n);
  if (n.value[0] === T.Number) return String(n.value[4].value);
  if (n.value[0] === T.Percentage) return n.value[4].value + "%";
  return String(n);
}
function specifiedMix(node, options, depth) {
  const groups = segments(node.value);
  const mode = groups.shift();
  if (
    mode.length < 2 ||
    String(mode[0]).toLowerCase() !== "in" ||
    groups.length !== 2
  )
    return "";
  const parts = [],
    weights = [];
  for (const pair of groups) {
    if (pair.length === 0 || pair.length > 2) return "";
    const weight = pair.find(
      (n) => n.type === "token" && n.value[0] === T.Percentage,
    );
    const arg = pair.find((n) => n !== weight);
    if (!arg) return "";
    const child = resolveInner(String(arg), options, depth + 1);
    if (!child) return "";
    parts.push(child);
    weights.push(weight?.value[4].value);
  }
  if (weights[0] === undefined && weights[1] !== undefined) {
    weights[0] = 100 - weights[1];
    weights[1] = undefined;
  }
  if (weights[0] === 50 && weights[1] === undefined) weights[0] = undefined;
  return (
    "color-mix(" +
    [
      mode.join(" "),
      ...parts.map(
        (s, i) => s + (weights[i] === undefined ? "" : " " + weights[i] + "%"),
      ),
    ].join(", ") +
    ")"
  );
}
const ordinary = new Set(["hex", "rgb", "hsl", "hwb"]);
function formatColor(c) {
  const { colorNotation: space, syntaxFlags: flags } = c;
  const alpha = opacity(c);
  const mixed = flags.has(F.ColorMix),
    relative = flags.has(F.RelativeColorSyntax);
  if (ordinary.has(space) && !mixed && !relative) {
    const channels = toBytes(c).join(", ");
    return alpha === 1
      ? "rgb(" + channels + ")"
      : "rgba(" + channels + ", " + alpha + ")";
  }
  const name = ordinary.has(space) ? "srgb" : space;
  const coords = ordinary.has(space) ? present(c, "srgb") : c.channels;
  const perceptual = ["lab", "lch", "oklab", "oklch"].includes(name);
  const printed = coords.map((x) => {
    if (Number.isNaN(x)) return "none";
    if (Math.abs(x) < 1e-12) return "0";
    return String(perceptual || mixed ? Number(x.toPrecision(6)) : round(x, 5));
  });
  return (
    (perceptual ? name + "(" : "color(" + name + " ") +
    printed.join(" ") +
    (alpha === 1 ? "" : " / " + alpha) +
    ")"
  );
}
function resolveInner(input, options, depth) {
  const spec = specified(options),
    fmt = options.format;
  const asHex = fmt === "hex" || fmt === "hexAlpha";
  const fail = spec ? "" : asHex || options.nullable ? null : transparent;
  if (depth > 48 || !input) return fail;
  let css = input.trim();
  if (/var\(/i.test(css)) {
    if (spec) return css;
    css = cssVar(css, options);
    if (!css) return fail;
  }
  if (/^currentcolor$/i.test(css)) {
    if (spec) return "currentcolor";
    if (!options.currentColor) return fail;
    return resolveInner(
      options.currentColor,
      { ...options, currentColor: undefined },
      depth + 1,
    );
  }
  if (!spec && /\bcurrentcolor\b/i.test(css))
    css = css.replace(
      /\bcurrentcolor\b/gi,
      () => options.currentColor || "transparent",
    );
  const node = single(css);
  if (!node) return fail;
  const fn = callName(node);
  if (fn === "light-dark") {
    const groups = segments(node.value);
    if (groups.length !== 2 || groups.some((g) => g.length !== 1)) return fail;
    if (!spec)
      return resolveInner(
        String(groups[options.colorScheme === "dark" ? 1 : 0][0]),
        options,
        depth + 1,
      );
    const pair = groups.map((g) =>
      resolveInner(String(g[0]), options, depth + 1),
    );
    return pair.every(Boolean) ? "light-dark(" + pair.join(", ") + ")" : fail;
  }
  // Validate the mix grammar against a concrete stand-in but preserve the
  // currentColor token for inheritance when writing a specified declaration.
  const deferred = spec && fn === "color-mix" && /\bcurrentcolor\b/i.test(css);
  const c = color(
    deferred ? single(css.replace(/\bcurrentcolor\b/gi, "transparent")) : node,
  );
  if (!c) return fail;
  if (asHex) return hex(c, fmt === "hexAlpha");
  if (spec) {
    if (c.syntaxFlags.has(F.ColorKeyword))
      return node.value[4].value.toLowerCase();
    if (fn === "color-mix") return specifiedMix(node, options, depth);
    if (fn === "contrast-color")
      return (
        "contrast-color(" +
        resolveInner(String(node.value.filter(clean)[0]), options, depth + 1) +
        ")"
      );
    if (c.syntaxFlags.has(F.RelativeColorSyntax)) {
      const items = node.value.filter(clean);
      const src = resolveInner(String(items[1]), options, depth + 1);
      if (!src) return fail;
      return (
        fn +
        "(from " +
        [src, ...items.slice(2).map(formatToken)].join(" ") +
        ")"
      );
    }
  }
  return formatColor(c);
}
// Cache only finished results whose meaning cannot depend on the document.
// Keep both the number of entries and the admitted string lengths bounded.
const cache = new Map();
function resolve(input, options = {}) {
  return cached("color", resolveInner, input, options);
}
function cached(kind, read, input, options) {
  if (typeof input !== "string")
    throw new TypeError("Expected a CSS color string");
  if (
    input.length > 192 ||
    (options.format &&
      !["specifiedValue", "computedValue", "hex", "hexAlpha"].includes(
        options.format,
      )) ||
    options.customProperty ||
    options.currentColor ||
    options.colorScheme ||
    options.dimension ||
    options.nullable
  )
    return read(input, options, 0);
  const key = kind + "/" + (options.format ?? "") + "\0" + input;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const answer = read(input, options, 0);
  if (
    (typeof answer === "string" && answer.length <= 512) ||
    (kind === "words" && answer.length <= 32)
  ) {
    if (cache.size >= 512) cache.delete(cache.keys().next().value);
    cache.set(key, answer);
  }
  return answer;
}
function isColor(value, options = {}) {
  return (
    typeof value === "string" &&
    Boolean(resolve(value, { ...options, format: "specifiedValue" }))
  );
}
function inputColor(input, options) {
  const css = cssVar(input, { ...options, format: "computedValue" });
  if (!css) return false;
  if (/^currentcolor$/i.test(css) || /^(?:light-dark|color-mix)\(/i.test(css)) {
    const result = resolve(css, {
      ...options,
      format: "computedValue",
      nullable: true,
    });
    return result ? color(single(result)) : false;
  }
  return color(single(css));
}
const convert = {
  numberToHex,
  colorToHex: (s, opt = {}) => hex(inputColor(s, opt), opt.alpha),
};
for (const [title, space] of Object.entries({
  A98Rgb: "a98-rgb",
  DisplayP3: "display-p3",
  DisplayP3Linear: "display-p3-linear",
  Hsl: "hsl",
  Hwb: "hwb",
  Lab: "lab",
  Lch: "lch",
  Oklab: "oklab",
  Oklch: "oklch",
  ProphotoRgb: "prophoto-rgb",
  Rec2020: "rec2020",
  Rgb: "rgb",
  Srgb: "srgb",
  Xyz: "xyz-d65",
  XyzD50: "xyz-d50",
})) {
  convert["colorTo" + title] = (s, opt = {}) => {
    const c = inputColor(s, opt);
    if (!c) return [0, 0, 0, 0];
    const target = space === "xyz-d65" && opt.d50 ? "xyz-d50" : space;
    let v = present(c, target);
    if (target === "rgb")
      v = ordinary.has(c.colorNotation)
        ? toBytes(c)
        : clip(v).map((x) => x * 255);
    else if (target === "hsl" || target === "hwb")
      v = v.map((x) => Math.round(x + 1e-10));
    else if (target.startsWith("xyz-"))
      v = v.map((x) => Number(x.toPrecision(6)));
    return [...v, opacity(c)];
  };
}
const position =
  /^(?:[+-]?(?:\d+\.?\d*|\.\d+)(?:%|px|em|rem|ch|ex|vw|vh|vmin|vmax|cm|mm|q|in|pt|pc|deg|grad|turn|rad)|0|(?:calc|min|max|clamp|var)\(.+\))$/i;
function direction(kind, text) {
  const header = text.toLowerCase();
  if (kind === "linear") {
    if (
      !/^(?:to (?:left|right|top|bottom)(?: (?:left|right|top|bottom))?|[+-]?(?:\d+\.?\d*|\.\d+)(?:deg|grad|turn|rad)|0|in [\w-]+(?: (?:longer|shorter|increasing|decreasing) hue)?)$/.test(
        header,
      )
    )
      return;
    if (
      /^to (?:(?:left|right) (?:left|right)|(?:top|bottom) (?:top|bottom))$/.test(
        header,
      )
    )
      return;
    return header === "to bottom" ? "" : text;
  }
  const parts = splitValue(text);
  const keywords =
    kind === "radial"
      ? [
          "circle",
          "ellipse",
          "closest-side",
          "closest-corner",
          "farthest-side",
          "farthest-corner",
        ]
      : ["from"];
  if (
    !parts.every(
      (p) =>
        keywords.includes(p) ||
        ["at", "left", "top", "right", "bottom", "center"].includes(p) ||
        position.test(p),
    )
  )
    return;
  if (parts.at(-1) === "at" || parts.at(-1) === "from") return;
  return text
    .replace(/(?:^| )at center(?: center)?$/, "")
    .replace(/^ellipse(?: |$)/, "");
}
function gradient(value, options) {
  const fail = specified(options) ? "" : "none";
  const node = single(value.trim());
  const name = callName(node),
    match = /^(?:repeating-)?(linear|conic|radial)-gradient$/.exec(name);
  if (!match) return fail;
  const groups = segments(node.value);
  const out = [];
  let stops = 0,
    hint = false;
  for (const [index, group] of groups.entries()) {
    if (!group.length) return fail;
    const first = String(group[0]);
    if (!isColor(first, options)) {
      if (!index) {
        const header = direction(match[1], group.join(" "));
        if (header === undefined) return fail;
        if (header) out.push(header);
        continue;
      }
      if (stops === 0 || hint || group.length !== 1 || !position.test(first))
        return fail;
      out.push(first);
      hint = true;
      continue;
    }
    if (
      group.length > 3 ||
      group.slice(1).some((n) => !position.test(String(n)))
    )
      return fail;
    const stop = resolve(first, options);
    if (!stop) return fail;
    out.push([stop, ...group.slice(1).map(formatToken)].join(" "));
    stops++;
    hint = false;
  }
  return stops < 2 || hint ? fail : name + "(" + out.join(", ") + ")";
}
const resolveGradient = (value, options = {}) =>
  cached("gradient", gradient, value, options);
const isGradient = (v, opts) =>
  typeof v === "string" &&
  Boolean(resolveGradient(v, { ...opts, format: "specifiedValue" }));
const utils = {
  cssVar,
  cssCalc,
  splitValue,
  resolveGradient,
  isGradient,
  isColor,
  resolveLengthInPixels,
  extractDashedIdent,
};
module.exports = { resolve, convert, utils, resolveGradient };
