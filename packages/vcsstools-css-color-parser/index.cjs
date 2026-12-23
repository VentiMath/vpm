"use strict";
const {
  namedColors,
  inGamut,
  contrast_ratio_wcag_2_1,
} = require("vcsstools-color-helpers");
const { TokenType: T, tokenize } = require("vcsstools-css-tokenizer");
const { parseComponentValue } = require("vcsstools-css-parser-algorithms");
const { calc } = require("vcsstools-css-calc");
const { convert, present, rgb } = require("./channels.cjs");
const ColorNotation = Object.freeze({
    A98_RGB: "a98-rgb",
    Display_P3: "display-p3",
    Linear_Display_P3: "display-p3-linear",
    HEX: "hex",
    HSL: "hsl",
    HWB: "hwb",
    LCH: "lch",
    Lab: "lab",
    Linear_sRGB: "srgb-linear",
    OKLCH: "oklch",
    OKLab: "oklab",
    ProPhoto_RGB: "prophoto-rgb",
    RGB: "rgb",
    sRGB: "srgb",
    Rec2020: "rec2020",
    XYZ_D50: "xyz-d50",
    XYZ_D65: "xyz-d65",
  }),
  SyntaxFlag = Object.freeze({
    ColorKeyword: "color-keyword",
    HasAlpha: "has-alpha",
    HasDimensionValues: "has-dimension-values",
    HasNoneKeywords: "has-none-keywords",
    HasNumberValues: "has-number-values",
    HasPercentageAlpha: "has-percentage-alpha",
    HasPercentageValues: "has-percentage-values",
    HasVariableAlpha: "has-variable-alpha",
    Hex: "hex",
    LegacyHSL: "legacy-hsl",
    LegacyRGB: "legacy-rgb",
    NamedColor: "named-color",
    RelativeColorSyntax: "relative-color-syntax",
    ColorMix: "color-mix",
    ColorMixVariadic: "color-mix-variadic",
    ContrastColor: "contrast-color",
    RelativeAlphaSyntax: "relative-alpha-syntax",
    Experimental: "experimental",
  });
const F = SyntaxFlag;
const spaces = new Set([
  "srgb",
  "srgb-linear",
  "display-p3",
  "display-p3-linear",
  "a98-rgb",
  "prophoto-rgb",
  "rec2020",
  "xyz-d50",
  "xyz-d65",
]);
const functions = new Set([
  "rgb",
  "hsl",
  "hwb",
  "lab",
  "lch",
  "oklab",
  "oklch",
]);
const clamp = (x, end = 1) => Math.min(end, Math.max(0, x));
const hue = (x) => (x >= 0 && x < 360 ? x : ((x % 360) + 360) % 360);
const hueIndex = (s) =>
  s === "hsl" || s === "hwb" ? 0 : s === "lch" || s === "oklch" ? 2 : -1;
const ident = (n) =>
  n?.type === "token" && n.value[0] === T.Ident
    ? n.value[4].value.toLowerCase()
    : "";
const slash = (n) =>
  n?.type === "token" && n.value[0] === T.Delim && n.value[4].value === "/";
const comma = (n) => n.type === "token" && n.value[0] === T.Comma;
const data = (colorNotation, channels, alpha, syntaxFlags) => ({
  colorNotation,
  channels,
  alpha,
  syntaxFlags,
});
function literal(token) {
  const key = token[4]?.value;
  if (token[0] === T.Ident) {
    const name = key.toLowerCase();
    if (name === "transparent")
      return data("rgb", [0, 0, 0], 0, new Set([F.ColorKeyword]));
    if (Object.hasOwn(namedColors, name))
      return data(
        "rgb",
        namedColors[name].map((x) => x / 255),
        1,
        new Set([F.ColorKeyword, F.NamedColor]),
      );
  } else if (
    token[0] === T.Hash &&
    /^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(key)
  ) {
    // Decode validated hex once. Four digits and eight digits put alpha last.
    const bits = key.length <= 4 ? 4 : 8;
    const mask = (1 << bits) - 1;
    const hasAlpha = key.length === 4 || key.length === 8;
    const packed = Number.parseInt(key, 16);
    const body = hasAlpha ? packed >>> bits : packed;
    return data(
      "hex",
      [
        (body >>> (bits * 2)) / mask,
        ((body >>> bits) & mask) / mask,
        (body & mask) / mask,
      ],
      hasAlpha ? (packed & mask) / mask : 1,
      new Set(hasAlpha ? [F.Hex, F.HasAlpha] : [F.Hex]),
    );
  }
  return false;
}
const axes = {
  hsl: "hsl",
  hwb: "hwb",
  lab: "lab",
  lch: "lch",
  oklab: "lab",
  oklch: "lch",
};
function variables(origin, space) {
  const key = axes[space] ?? (space.startsWith("xyz-") ? "xyz" : "rgb");
  const v = present(origin, space),
    map = new Map();
  for (let i = 0; i < 3; i++)
    map.set(key[i], String(space === "rgb" ? v[i] * 255 : v[i]));
  map.set("alpha", String(origin.alpha));
  return map;
}
// Resolve an expression in isolation. Never replace a caller-owned node.
function term(node, globals) {
  if (node.type === "function") {
    const reduced = calc(String(node), {
      globals,
      toCanonicalUnits: true,
      rawPercentages: true,
    });
    const seq = tokenize({ css: reduced });
    return seq.length === 2 ? seq[0] : undefined;
  }
  if (node.type !== "token") return;
  const id = ident(node);
  if (globals?.has(id)) return tokenize({ css: globals.get(id) })[0];
  return node.value;
}
function coordinate(token, space, i, flags, legacy) {
  if (!token) return;
  const type = token[0],
    v = token[4]?.value;
  if (!legacy && type === T.Ident && v.toLowerCase() === "none") {
    flags.add(F.HasNoneKeywords);
    return NaN;
  }
  if (i === hueIndex(space)) {
    if (type === T.Number) return hue(v);
    if (type !== T.Dimension) return;
    const unit = token[4].unit.toLowerCase();
    const multiplier = { deg: 1, grad: 0.9, turn: 360, rad: 180 / Math.PI }[
      unit
    ];
    if (typeof multiplier !== "number") return;
    flags.add(F.HasDimensionValues);
    return hue(v * multiplier);
  }
  const pct = type === T.Percentage;
  if (!pct && type !== T.Number) return;
  if (legacy && space === "hsl" && !pct) return;
  flags.add(pct ? F.HasPercentageValues : F.HasNumberValues);
  if (space === "rgb") return v / (pct ? 100 : 255);
  if (space === "hsl") return i === 1 ? Math.max(0, v) : v;
  if (space === "hwb") return v;
  if (spaces.has(space)) return pct ? v / 100 : v;
  const ok = space.startsWith("ok");
  if (i === 0) return clamp(ok && pct ? v / 100 : v, ok ? 1 : 100);
  const polar = space.endsWith("ch");
  const channel = pct ? v * (ok ? 0.004 : polar ? 1.5 : 1.25) : v;
  return polar ? Math.max(0, channel) : channel;
}
function triplet(space, list, depth) {
  const flags = new Set();
  let origin;
  if (ident(list[0]) === "from") {
    origin = read(list[1], depth + 1);
    if (!origin) return false;
    list = list.slice(2);
    flags.add(F.RelativeColorSyntax);
  }
  if (space === "color") {
    space = ident(list.shift());
    if (space === "xyz") space = "xyz-d65";
    if (!spaces.has(space)) return false;
  }
  const globals = origin ? variables(origin, space) : undefined;
  const legacy = list.some(comma);
  if (legacy) {
    if (
      origin ||
      !(space === "rgb" || space === "hsl") ||
      !(list.length === 5 || list.length === 7) ||
      list.some((n, i) => comma(n) !== Boolean(i % 2))
    )
      return false;
    flags.add(space === "rgb" ? F.LegacyRGB : F.LegacyHSL);
    list = list.filter((n) => !comma(n));
  } else if (list.length !== 3 && !(list.length === 5 && slash(list[3])))
    return false;
  const coords = [];
  for (let i = 0; i < 3; i++) {
    const val = coordinate(term(list[i], globals), space, i, flags, legacy);
    if (val === undefined) return false;
    coords.push(val);
  }
  if (
    legacy &&
    space === "rgb" &&
    flags.has(F.HasNumberValues) &&
    flags.has(F.HasPercentageValues)
  )
    return false;
  let alpha = origin ? origin.alpha : 1;
  if (list.length > 3) {
    const last = list.at(-1);
    flags.add(F.HasAlpha);
    if (
      last.type === "function" &&
      last.getName().toLowerCase() === "var" &&
      last.value.some((n) => ident(n).startsWith("--"))
    ) {
      alpha = last;
      flags.add(F.HasVariableAlpha);
    } else if (!legacy && ident(last) === "none") {
      alpha = NaN;
      flags.add(F.HasNoneKeywords);
    } else {
      const tok = term(last, globals);
      if (tok?.[0] === T.Percentage) {
        alpha = clamp(tok[4].value / 100);
        if (legacy || space === "hsl" || space === "hwb")
          flags.add(F.HasPercentageAlpha);
      } else if (tok?.[0] === T.Number) alpha = clamp(tok[4].value);
      else return false;
    }
  }
  return data(space, coords, alpha, flags);
}
// Hue is circular and does not participate in premultiplication by alpha.
function along(a, b, method) {
  let delta = b - a;
  if (method === "shorter") {
    if (delta > 180) delta -= 360;
    else if (delta < -180) delta += 360;
  }
  if (method === "longer" && Math.abs(delta) < 180)
    delta += delta > 0 ? -360 : 360;
  if (method === "increasing" && delta < 0) delta += 360;
  if (method === "decreasing" && delta > 0) delta -= 360;
  return a + delta;
}
function mix(list, depth) {
  const parts = [[]];
  for (const item of list)
    if (comma(item)) parts.push([]);
    else parts.at(-1).push(item);
  let space = "oklab",
    method = "shorter";
  if (ident(parts[0][0]) === "in") {
    const args = parts.shift();
    space = ident(args[1]);
    if (space === "xyz") space = "xyz-d65";
    if (space === "rgb" || (!spaces.has(space) && !functions.has(space)))
      return false;
    if (args.length !== 2) {
      method = ident(args[2]);
      if (
        args.length !== 4 ||
        hueIndex(space) < 0 ||
        ident(args[3]) !== "hue" ||
        !["shorter", "longer", "increasing", "decreasing"].includes(method)
      )
        return false;
    }
  }
  if (parts.length < 2) return false;
  const items = [];
  let total = 0,
    rest = 0;
  for (const group of parts) {
    if (group.length < 1 || group.length > 2) return false;
    let weight;
    if (group.length === 2) {
      const first = termWeight(group[0]);
      weight = first ?? termWeight(group[1]);
      if (weight == null || weight < 0 || weight > 1) return false;
      if (first != null) group.shift();
      total += weight;
    } else rest++;
    const value = read(group[0], depth + 1);
    if (!value || typeof value.alpha !== "number") return false;
    items.push({
      coords: convert(value.channels, value.colorNotation, space),
      alpha: value.alpha,
      weight,
    });
  }
  const share = rest ? Math.max(0, 1 - total) / rest : 0;
  total += rest * share;
  if (total <= 0) return false;
  let alphaSum = 0;
  const backup = items.find((x) => !Number.isNaN(x.alpha))?.alpha ?? 1;
  for (const x of items) {
    x.weight = (x.weight ?? share) / total;
    if (Number.isNaN(x.alpha)) x.alpha = backup;
    alphaSum += x.alpha * x.weight;
  }
  const coords = [];
  for (let k = 0; k < 3; k++) {
    const angle = k === hueIndex(space);
    const valid = items.find((x) => !Number.isNaN(x.coords[k]));
    if (!valid) {
      coords.push(NaN);
      continue;
    }
    let sum = 0,
      prev;
    for (const item of items) {
      let v = item.coords[k];
      if (Number.isNaN(v)) v = valid.coords[k];
      if (angle && prev !== undefined) v = along(prev, v, method);
      prev = v;
      sum += v * item.weight * (angle ? 1 : item.alpha);
    }
    coords.push(angle ? hue(sum) : alphaSum ? sum / alphaSum : 0);
  }
  const flags = new Set([F.ColorMix]);
  if (parts.length > 2) flags.add(F.ColorMixVariadic);
  return data(
    space === "srgb" ? "rgb" : space,
    coords,
    alphaSum * Math.min(1, total),
    flags,
  );
}
function termWeight(node) {
  if (node.type === "function" && node.getName().toLowerCase() !== "calc")
    return;
  const token = term(node);
  if (token?.[0] === T.Percentage) return token[4].value / 100;
}
function read(node, depth) {
  if (!node || depth > 64) return false;
  if (node.type === "token") return literal(node.value);
  if (node.type !== "function") return false;
  let name = node.getName().toLowerCase();
  if (name === "rgba" || name === "hsla") name = name.slice(0, 3);
  const list = node.value.filter(
    (n) => n.type !== "whitespace" && n.type !== "comment",
  );
  if (name === "color-mix") return mix(list, depth);
  if (name === "contrast-color" && list.length === 1) {
    const v = read(list[0], depth + 1);
    if (!v) return false;
    const fg = rgb(v),
      black = [0, 0, 0],
      white = [1, 1, 1];
    return data(
      "rgb",
      contrast_ratio_wcag_2_1(fg, black) > contrast_ratio_wcag_2_1(fg, white)
        ? black
        : white,
      1,
      new Set([F.ContrastColor, F.Experimental]),
    );
  }
  if (!functions.has(name) && name !== "color") return false;
  return triplet(name, list, depth);
}
function color(node) {
  return read(node, 0);
}
const colorDataFitsRGB_Gamut = (c) => inGamut(present(c, "srgb"));
const colorDataFitsDisplayP3_Gamut = (c) => inGamut(present(c, "display-p3"));
const printable = (v) => (Number.isNaN(v) ? "none" : String(v));
function modern(space, values, alpha) {
  const channels = values.map((x, i) => {
    if (Number.isNaN(x)) return "none";
    if (i === hueIndex(space)) return String(hue(x));
    return (
      String(x) + (i > 0 && (space === "hsl" || space === "hwb") ? "%" : "")
    );
  });
  const open = spaces.has(space) ? "color(" + space + " " : space + "(";
  return (
    open +
    channels.join(" ") +
    (alpha === 1 ? "" : " / " + printable(alpha)) +
    ")"
  );
}
function legacy(name, values, alpha) {
  return (
    name +
    (alpha === 1 ? "" : "a") +
    "(" +
    values.join(", ") +
    (alpha === 1 ? "" : ", " + alpha) +
    ")"
  );
}
const bytes = (channels) => channels.map((v) => Math.round(v * 255 + 1e-10));
function computedValue(c, convertHue = true) {
  const { colorNotation: space, alpha, channels, syntaxFlags: flags } = c;
  if (
    space === "rgb" ||
    space === "hex" ||
    ((space === "hsl" || space === "hwb") &&
      convertHue &&
      !flags.has(F.HasNoneKeywords))
  ) {
    const v = convert(channels, space, "srgb");
    if (
      flags.has(F.RelativeColorSyntax) ||
      flags.has(F.ColorMix) ||
      flags.has(F.HasNoneKeywords)
    )
      return modern("srgb", v, alpha);
    return legacy("rgb", bytes(v), alpha);
  }
  return modern(space, channels, alpha);
}
const fixed = (v, n) => Number(v.toFixed(n));
const opacity = (c) =>
  typeof c.alpha === "number" ? fixed(c.alpha || 0, 3) : c.alpha;
const asNode = (css) => parseComponentValue(tokenize({ css }));
function serializeRGB(c, map = true) {
  return asNode(legacy("rgb", bytes(rgb(c, "srgb", map)), opacity(c)));
}
function serializeHSL(c, map = true) {
  const [h, s, l] = convert(rgb(c, "srgb", map), "srgb", "hsl");
  return asNode(
    legacy(
      "hsl",
      [Math.round(h || 0), Math.round(s) + "%", Math.round(l) + "%"],
      opacity(c),
    ),
  );
}
function serializeP3(c, map = true) {
  return asNode(
    modern(
      "display-p3",
      rgb(c, "display-p3", map).map((x) => fixed(x, 5)),
      opacity(c),
    ),
  );
}
function serializeOKLCH(c) {
  return asNode(
    modern(
      "oklch",
      present(c, "oklch").map((x, i) =>
        i === 2 ? Number(x.toPrecision(6)) : fixed(x, 5),
      ),
      opacity(c),
    ),
  );
}
module.exports = {
  ColorNotation,
  SyntaxFlag,
  color,
  computedValue,
  colorDataFitsRGB_Gamut,
  colorDataFitsDisplayP3_Gamut,
  serializeRGB,
  serializeHSL,
  serializeP3,
  serializeOKLCH,
};
