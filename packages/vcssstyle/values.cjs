"use strict";
const { lexer } = require("vcss-tree").fork(
  require("vcsstools-css-syntax-patches-for-csstree").next,
);
const { resolve, utils } = require("vasamuzakjp-css-color");
const options = { format: "specifiedValue" };
const sides = ["top", "right", "bottom", "left"];
const borderParts = ["width", "style", "color"];
const reset = /^(?:initial|inherit|revert|revert-layer|unset)$/i;
const properties = new Set(Object.keys(lexer.properties));
// The jsdom declaration object has a narrower surface than the lexer.
const aliases = new Map([
  ["-webkit-box-pack", "justify-content"],
  ["-webkit-box-align", "align-items"],
]);
for (const key of [
  "transform",
  "flex",
  "flex-grow",
  "flex-direction",
  "flex-shrink",
  "flex-wrap",
  "align-items",
  "align-self",
  "align-content",
  "justify-content",
  "transition",
  "user-select",
  "appearance",
  "animation-name",
  "animation-duration",
])
  aliases.set("-webkit-" + key, key);
for (const key of aliases.keys()) properties.add(key);
properties.add("field-sizing");
properties.add("writing-mode");
properties.delete("-webkit-tap-highlight-color");
properties.delete("-webkit-overflow-scrolling");
const shorthands = new Map();
for (const key of ["margin", "padding"])
  shorthands.set(
    key,
    sides.map((s) => key + "-" + s),
  );
for (const part of borderParts)
  shorthands.set(
    "border-" + part,
    sides.map((s) => "border-" + s + "-" + part),
  );
const cache = new Map();
function compress(values) {
  const [a, b, c, d] = values;
  return values.slice(0, b !== d ? 4 : a !== c ? 3 : a !== b ? 2 : 1).join(" ");
}
function dimension(v, px = true) {
  if (/^calc\(/i.test(v)) {
    const result = utils.cssCalc(v, options);
    // Combine runs of simple subtractions with compatible dimensions.
    const parts = /^calc\(([-+.\d]+[%a-z]+)((?: - [.\d]+[a-z]+)+)\)$/i.exec(
      result,
    );
    if (parts) {
      const terms = new Map();
      for (const [, amount, unit] of parts[2].matchAll(/ - ([.\d]+)([a-z]+)/gi))
        terms.set(unit, (terms.get(unit) || 0) + Number(amount));
      const values = [...terms.keys()]
        .sort()
        .map((k) => Number(terms.get(k).toPrecision(12)) + k);
      if (values.length === 1)
        return "calc(" + parts[1] + " - " + values[0] + ")";
      return "calc(" + parts[1] + " + (-1 * (" + values.join(" + ") + ")))";
    }
    return result;
  }
  const match = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?)([a-z%]*)$/i.exec(
    v,
  );
  if (!match) return v;
  const n = Number(match[1]);
  return String(n) + (match[2].toLowerCase() || (px && n === 0 ? "px" : ""));
}
function color(v) {
  // cssstyle limits specified color syntax to what its serializer supports.
  if (
    /^(?:contrast-color\(|color\(from\b)/i.test(v) ||
    /^[\w-]+\(from\b.+\/\s*[.\d]+%\s*\)$/i.test(v)
  )
    return "";
  const result = resolve(v, options)?.replace(
    /^(rgb|hsl)a\(from /i,
    "$1(from ",
  );
  if (result) return result;
  if (/^[a-z]+$/i.test(v) && lexer.matchType("color", v).matched)
    return v.toLowerCase();
  return "";
}
function urls(v) {
  return v.replace(
    /url\(\s*(?:"([^"]*)"|'([^']*)'|([^'"()]*?))\s*\)/gi,
    (_, a, b, c) => 'url("' + (a ?? b ?? c).replace(/"/g, '\\"') + '")',
  );
}
function image(v) {
  if (/gradient\(/i.test(v)) return utils.resolveGradient(v, options) || v;
  return urls(v);
}
function position(v) {
  const args = utils.splitValue(v);
  if (args.length !== 1) return v;
  if (/^(top|bottom)$/i.test(v)) return "center " + v;
  return v + " center";
}
function simple(key, value) {
  if (reset.test(value)) return value.toLowerCase();
  if (
    key === "color" ||
    key === "background-color" ||
    /^border-(top|right|bottom|left)-color$/.test(key) ||
    key === "outline-color"
  ) {
    if (key === "outline-color" && value === "auto") return value;
    return color(value);
  }
  if (key === "display") {
    const parts = new Set(value.toLowerCase().split(/\s+/));
    if (parts.has("list-item"))
      return [
        parts.has("inline") ? "inline" : parts.has("run-in") ? "run-in" : "",
        parts.has("flow-root") ? "flow-root" : "",
        "list-item",
      ]
        .filter(Boolean)
        .join(" ");
    for (const name of ["grid", "flex", "table"])
      if (parts.has(name)) return (parts.has("inline") ? "inline-" : "") + name;
    if (parts.has("flow-root"))
      return parts.has("inline") ? "inline-block" : "flow-root";
    if (parts.has("flow")) return parts.has("inline") ? "inline" : "block";
  }
  if (
    /^(?:top|bottom|left|right|width|height|max-(?:width|height)|min-(?:width|height)|font-size|(?:margin|padding)-(?:top|right|bottom|left)|border-(?:top|bottom|right|left)-width)$/.test(
      key,
    )
  )
    return dimension(value);
  if (/^(?:opacity|line-height|flex-grow|flex-shrink)$/.test(key))
    return dimension(value, false);
  if (key === "border-spacing")
    return utils
      .splitValue(value)
      .map((v) => dimension(v))
      .join(" ");
  if (key === "background-image") return image(value);
  if (key === "background-position") return position(value);
  if (key === "font-family")
    return utils.splitValue(value, { delimiter: "," }).join(", ");
  if (
    /^(?:inset|padding|margin|border-radius|outline|gap|column-gap|row-gap|overflow-clip-margin|flex-basis|scroll-padding|scroll-margin)(?:-|$)/.test(
      key,
    )
  )
    return dimension(value);
  if (
    value.startsWith("--") ||
    /^(?:animation-name|grid-area|font-feature-settings|container|will-change)$/.test(
      key,
    )
  )
    return value;
  return /^[a-z-]+$/i.test(value) ? value.toLowerCase() : value;
}
function quad(key, value) {
  const keys = shorthands.get(key);
  const parts = utils.splitValue(value).map((x) => simple(keys[0], x));
  if (parts.some((v) => !v)) return null;
  const [top, right = top, bottom = top, left = right] = parts;
  const expanded = [top, right, bottom, left];
  return {
    value: compress(expanded),
    fields: keys.map((name, i) => [name, expanded[i]]),
  };
}
function border(key, value) {
  const fields = [];
  let width, style, tint;
  for (const part of utils.splitValue(value)) {
    if (lexer.matchType("line-width", part).matched) width = dimension(part);
    else if (lexer.matchType("line-style", part).matched)
      style = part.toLowerCase();
    else tint = color(part);
  }
  const pieces = [width || "medium", style || "none", tint || "currentcolor"];
  const text =
    [width, style === "none" ? null : style, tint].filter(Boolean).join(" ") ||
    "medium";
  if (key !== "border")
    return {
      value: text,
      fields: borderParts.map((part, i) => [key + "-" + part, pieces[i]]),
    };
  // The same twelve declarations can be grouped by side or by component.
  const groups = new Map();
  for (const [i, part] of borderParts.entries()) {
    const group = "border-" + part;
    const names = shorthands.get(group);
    groups.set(group, names);
    for (const n of names) fields.push([n, pieces[i]]);
  }
  for (const [i, part] of borderParts.entries())
    fields.push(["border-" + part, pieces[i]]);
  for (const side of sides) {
    const name = "border-" + side;
    fields.push([name, text]);
    groups.set(
      name,
      borderParts.map((part) => name + "-" + part),
    );
  }
  return { value: text, fields, groups };
}
function flex(value) {
  let grow = "1",
    shrink = "1",
    basis = "0%";
  if (value === "none" || value === "auto") {
    basis = "auto";
    if (value === "none") grow = "0";
  } else {
    let numbers = 0;
    for (const part of utils.splitValue(value)) {
      if (Number.isFinite(+part) && numbers < 2) {
        if (numbers === 0) grow = String(+part);
        else shrink = String(+part);
        numbers++;
      } else basis = dimension(part);
    }
  }
  return {
    value: grow + " " + shrink + " " + basis,
    fields: [
      ["flex-grow", grow],
      ["flex-shrink", shrink],
      ["flex-basis", basis],
    ],
  };
}
function background(value) {
  const fields = {
    image: "none",
    position: "0% 0%",
    size: "auto",
    repeat: "repeat",
    origin: "padding-box",
    clip: "border-box",
    attachment: "scroll",
    color: "transparent",
  };
  const positions = [],
    sizes = [],
    boxes = [],
    ordered = [];
  let after = false;
  for (const part of utils.splitValue(value)) {
    if (part === "/") {
      after = true;
      continue;
    }
    if (part === "none" || /^(?:url|[-a-z]*gradient)\(/i.test(part))
      ordered.push((fields.image = image(part)));
    else if (/^(?:no-repeat|repeat[xy-]*|space|round)$/.test(part))
      ordered.push((fields.repeat = part));
    else if (/^(?:scroll|fixed|local)$/.test(part))
      ordered.push((fields.attachment = part));
    else if (/-box$/.test(part)) {
      boxes.push(part);
      ordered.push(part);
    } else if (lexer.matchType("color", part).matched) {
      fields.color = color(part);
      if (!fields.color) return null;
      ordered.push(fields.color);
    } else {
      if (!positions.length) ordered.push(null);
      if (after) sizes.push(part);
      else positions.push(part);
    }
  }
  if (positions.length) fields.position = position(positions.join(" "));
  if (sizes.length) fields.size = sizes.join(" ");
  if (boxes.length) {
    fields.origin = boxes[0];
    fields.clip = boxes.at(-1);
  }
  const text = ordered
    .map(
      (x) => x ?? fields.position + (sizes.length ? " / " + fields.size : ""),
    )
    .join(" ");
  return {
    value: text,
    fields: Object.entries(fields).map(([k, v]) => ["background-" + k, v]),
  };
}
function font(value) {
  const tokens = utils.splitValue(value);
  const fields = {
    "font-style": "normal",
    "font-variant": "normal",
    "font-weight": "normal",
    "font-size": "",
    "line-height": "normal",
    "font-family": "",
  };
  let i = 0;
  for (; i < tokens.length; i++) {
    const part = tokens[i],
      key = part.split("/")[0];
    if (lexer.matchProperty("font-size", key).matched) break;
    if (part === "italic" || part === "oblique") fields["font-style"] = part;
    else if (part === "small-caps") fields["font-variant"] = part;
    else fields["font-weight"] = part;
  }
  if (i === tokens.length) return { value };
  const [size, h] = tokens[i++].split("/");
  fields["font-size"] = dimension(size);
  let line = h;
  if (!line && tokens[i] === "/") {
    line = tokens[i + 1];
    i += 2;
  }
  if (line) fields["line-height"] = line;
  fields["font-family"] = simple("font-family", tokens.slice(i).join(" "));
  return {
    value: [
      ...Object.values(fields)
        .slice(0, 3)
        .filter((x) => x !== "normal"),
      fields["font-size"],
      ...(line ? ["/", line] : []),
      fields["font-family"],
    ].join(" "),
    fields: Object.entries(fields),
  };
}
function normalize(key, value) {
  if (reset.test(value)) return { value: value.toLowerCase() };
  if (/var\(/i.test(value)) {
    if (!/var\(\s*--/.test(value) || /[;{}]/.test(value)) return null;
    return { value };
  }
  if (key === "-webkit-box-pack")
    return /^(start|end|center|justify)$/.test(value) ? { value } : null;
  // The compact lexer lacks writing-mode. Preserve legacy SVG spellings
  // here and resolve their physical axes only in computed styles.
  if (key === "writing-mode")
    return /^(?:horizontal-tb|(?:vertical|sideways)-(?:rl|lr)|(?:lr|rl)(?:-tb)?|tb(?:-rl)?)$/i.test(
      value,
    )
      ? { value: value.toLowerCase() }
      : null;
  if (key === "field-sizing")
    return /^(fixed|content)$/.test(value) ? { value } : null;
  if (/^calc-size\(/i.test(value)) return null;
  if (!lexer.matchProperty(aliases.get(key) || key, value).matched) return null;
  if (shorthands.has(key)) return quad(key, value);
  if (/^border(?:-left|-top|-right|-bottom)?$/.test(key))
    return border(key, value);
  if (key === "flex") return flex(value);
  if (key === "background")
    value = utils.splitValue(value, { delimiter: "/" }).join(" / ");
  if (
    key === "background" &&
    utils.splitValue(value, { delimiter: "," }).length === 1
  )
    return background(value);
  if (key === "font") return font(value);
  const normalized = simple(key, value);
  return normalized ? { value: normalized } : null;
}
// These properties all accept a nonnegative length or percentage.
// Already canonical sizes from layout updates need neither a grammar walk
// nor a place in the shared cache. Leave signs, precision and math to it.
const sized =
  /^(?:(?:min-|max-)?(?:width|height)|font-size|(?:(?:padding|margin)-)?(?:left|right|top|bottom))$/;
const canonicalSize =
  /^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{0,5}[1-9])?(?:px|em|rem|vw|vh|%)$/;
function prepare(key, value) {
  if (sized.test(key) && canonicalSize.test(value)) return { value };
  if (key.startsWith("--")) return { value };
  if (!properties.has(key)) return null;
  if (value.length > 512) return normalize(key, value);
  const id = key + ":" + value;
  if (cache.has(id)) return cache.get(id);
  const result = normalize(key, value);
  if (cache.size >= 1024) cache.delete(cache.keys().next().value);
  cache.set(id, result);
  return result;
}
module.exports = { prepare, properties, shorthands, compress };
