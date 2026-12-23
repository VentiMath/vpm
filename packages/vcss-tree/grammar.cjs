"use strict";
const { css } = require("vmdn-data");
const { parse } = require("./syntax.cjs");
const records = (table) =>
  Object.fromEntries(Object.entries(table).map(([k, v]) => [k, v.syntax]));
const defaults = {
  properties: {
    ...records(css.properties),
    cursor: "[ <url> [ <number> <number> ]? , ]* <cursor-predefined>",
    "-webkit-font-smoothing":
      "auto | none | antialiased | subpixel-antialiased",
    "-moz-osx-font-smoothing": "auto | grayscale",
    "container-type": "normal | [ size | inline-size ] || scroll-state",
    display: css.properties.display.syntax + " | inline-list-item",
    "overflow-x": css.properties["overflow-x"].syntax,
    "text-size-adjust": "auto | none | <percentage>",
    clip: "auto | rect( [ auto | <length> ]#{4} )",
  },
  types: {
    ...records(css.syntaxes),
    "content-list": "[ <image> | <quote> | <counter> | <string> | <attr()> ]+",
    "color-mix()":
      "color-mix( <color-interpolation-method> , [ <color> && <percentage [0,100]>? ]#{2} )",
    "color()":
      "color( [ <predefined-rgb> | xyz | xyz-d50 | xyz-d65 | <dashed-ident> ] [ <number-percentage> | none ]{3} [ / [ <alpha-value> | none ] ]? )",
    "generic-family": "<generic-complete> | <generic-incomplete>",
    "position-area":
      "[ left | right | x-start | x-end | span-left | span-right | inline-start | inline-end | center | span-all ] || [ top | bottom | y-start | y-end | span-top | span-bottom | block-start | block-end | center | span-all ]",
    "overflow-position": "safe | unsafe",
  },
  atrules: css.atRules,
};
function extend(base, extra) {
  if (!extra) return base;
  const out = { ...base };
  for (const [key, v] of Object.entries(extra)) {
    if (v == null) {
      delete out[key];
      continue;
    }
    if (typeof v !== "string") continue;
    const text = v.trim();
    out[key] = text.startsWith("|")
      ? base[key]
        ? base[key] + " " + text
        : text.slice(1)
      : text;
  }
  return out;
}
// Parse value-definition notation independently of the CSS being checked.
// Sequence binds most tightly, then &&, || and finally single-choice |.
function compile(source) {
  const words =
    source.match(/<[^>]+>|'[^']*'|\{[\d,]+\}|\|\||&&|[\w-]+\(|[\w-]+|[^\s]/g) ||
    [];
  let i = 0;
  function atom() {
    const token = words[i++];
    if (!token) throw new SyntaxError("Expected grammar term");
    let item;
    if (token === "[" || token.endsWith("(")) {
      const group = token === "[";
      const child = expression(0);
      if (words[i++] !== (group ? "]" : ")"))
        throw new SyntaxError("Unclosed CSS definition");
      item = group
        ? child
        : { kind: "fn", name: token.slice(0, -1).toLowerCase(), child };
    } else if (token.startsWith("<")) {
      const [name, range] = token.slice(1, -1).split(/\s+/, 2);
      item = { kind: "ref", name };
      if (range)
        [item.min, item.max] = range
          .slice(1, -1)
          .split(",")
          .map((v) =>
            v === "∞" ? Infinity : v === "-∞" ? -Infinity : parseFloat(v),
          );
    } else
      item = {
        kind: "word",
        text: (token.startsWith("'")
          ? token.slice(1, -1)
          : token
        ).toLowerCase(),
      };
    const comma = words[i] === "#";
    if (comma) i++;
    const mod = words[i];
    if (mod === "!" && token === "[") {
      i++;
      return { kind: "required", child: item };
    }
    let min = 1,
      max = comma ? Infinity : 1;
    if (mod === "?" || mod === "*" || mod === "+") {
      i++;
      min = mod === "+" ? 1 : 0;
      if (mod !== "?") max = Infinity;
    } else if (mod?.startsWith("{")) {
      i++;
      const bounds = mod.slice(1, -1).split(",");
      min = Number(bounds[0]);
      max = bounds.length === 1 ? min : Number(bounds[1] || Infinity);
    }
    return min === 1 && max === 1
      ? item
      : { kind: "repeat", child: item, comma, min, max };
  }
  const operators = ["|", "||", "&&"];
  function expression(priority) {
    const op = operators[priority];
    const parts = [];
    if (op) {
      parts.push(expression(priority + 1));
      while (words[i] === op) {
        i++;
        parts.push(expression(priority + 1));
      }
    } else {
      while (
        i < words.length &&
        !operators.includes(words[i]) &&
        words[i] !== "]" &&
        words[i] !== ")"
      )
        parts.push(atom());
    }
    // A comma separating a trailing optional argument is part of that argument.
    if (
      !op &&
      parts.length >= 3 &&
      parts.at(-2).text === "," &&
      parts.at(-1).min === 0
    ) {
      const arg = parts.pop(),
        comma = parts.pop();
      parts.push({
        kind: "repeat",
        child: { kind: "sequence", parts: [comma, { ...arg, min: 1 }] },
        min: 0,
        max: 1,
      });
    }
    if (
      !op &&
      parts.length >= 3 &&
      parts[1].text === "," &&
      parts[0].min === 0
    ) {
      const [arg, comma] = parts.splice(0, 2);
      parts.unshift({
        kind: "repeat",
        child: { kind: "sequence", parts: [{ ...arg, min: 1 }, comma] },
        min: 0,
        max: 1,
      });
    }
    if (
      op === "|" &&
      parts.length > 4 &&
      parts.every((p) => p.kind === "word" && /^[a-z-]/i.test(p.text))
    )
      return { kind: "keywords", values: new Set(parts.map((p) => p.text)) };
    return parts.length === 1 ? parts[0] : { kind: op || "sequence", parts };
  }
  const root = expression(0);
  if (i !== words.length) throw new SyntaxError("Extra CSS definition input");
  return root;
}
const dimensions = {
  length:
    /^(?:px|cm|mm|q|in|pt|pc|r?(?:em|ex|ch|cap|ic|lh)|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max))$/i,
  angle: /^(?:deg|turn|grad|rad)$/i,
  flex: /^fr$/i,
  time: /^m?s$/i,
  resolution: /^(?:dpi|dpcm|dppx|x)$/i,
};
defaults.properties.position += " | -webkit-sticky";
defaults.types["-non-standard-display"] =
  "-webkit-box | -webkit-inline-box | -moz-box | -moz-inline-box | -ms-inline-flexbox | -webkit-flex | -webkit-inline-flex | -ms-grid | -ms-inline-grid";
defaults.properties.display += " | <-non-standard-display>";
defaults.types["-non-standard-size"] =
  "-moz-available | -webkit-fill-available | -moz-fit-content | -webkit-fit-content | -moz-max-content | -webkit-max-content | -moz-min-content | -webkit-min-content";
for (const axis of ["width", "height", "inline-size", "block-size"])
  for (const prefix of ["", "min-", "max-"]) {
    defaults.properties[prefix + axis] += " | <-non-standard-size>";
  }
function unresolved(nodes) {
  for (const n of nodes)
    if (
      (n.type === "Function" && n.name.toLowerCase() === "var") ||
      (n.children && unresolved(n.children))
    )
      return true;
  return false;
}
const wide = /^(?:initial|inherit|unset|revert|revert-layer)$/i;
const math =
  /^(?:calc|min|max|clamp|round|mod|rem|sin|cos|tan|asin|acos|atan|atan2|pow|sqrt|hypot|log|exp|abs|sign)$/i;
const numeric = new Set([
  "number",
  "integer",
  "percentage",
  "length",
  "angle",
  "time",
  "flex",
  "resolution",
]);
function terminal(name, x) {
  if (!x) return false;
  if (x.type === "Function" && numeric.has(name) && math.test(x.name))
    return true;
  switch (name) {
    case "integer":
      return x.type === "Number" && /^[+-]?\d+$/.test(x.value);
    case "number":
      return x.type === "Number";
    case "percentage":
      return x.type === "Percentage";
    case "zero":
      return x.type === "Number" && Number(x.value) === 0;
    case "ident":
    case "ident-token":
      return x.type === "Identifier";
    case "grid-ident":
      return terminal("custom-ident", x) && !/^(?:auto|span)$/i.test(x.name);
    case "custom-ident":
      return (
        x.type === "Identifier" &&
        !wide.test(x.name) &&
        !/^default$/i.test(x.name)
      );
    case "dashed-ident":
    case "custom-property-name":
      return (
        x.type === "Identifier" && x.name.startsWith("--") && x.name.length > 2
      );
    case "string":
      return x.type === "String";
    case "url":
    case "url-token":
      return x.type === "Url";
    case "hex-color":
      return (
        x.type === "Hash" &&
        /^(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(x.value)
      );
    case "dimension":
    case "dimension-token":
      return x.type === "Dimension";
    case "function-token":
      return x.type === "Function";
    case "length":
      if (x.type === "Number" && Number(x.value) === 0) return true;
  }
  return (
    x.type === "Dimension" &&
    Object.hasOwn(dimensions, name) &&
    dimensions[name].test(x.unit)
  );
}
function union(out, points) {
  for (const p of points) if (!out.includes(p)) out.push(p);
}
class Lexer {
  constructor(parent = defaults, config = {}) {
    this.properties = extend(parent.properties, config.properties);
    this.types = extend(parent.types, config.types);
    this.atrules = { ...parent.atrules, ...config.atrules };
    this.compiled = new Map();
  }
  rule(name) {
    if (this.compiled.has(name)) return this.compiled.get(name);
    const property = name.startsWith("'");
    const key = property ? name.slice(1, -1) : name;
    const table = property ? this.properties : this.types;
    if (!Object.hasOwn(table, key)) return null;
    // A named grid line cannot consume the span or auto keyword.
    const parsed = compile(
      name === "grid-line"
        ? table[key].replaceAll("<custom-ident>", "<grid-ident>")
        : table[key],
    );
    this.compiled.set(name, parsed);
    return parsed;
  }
  // Each expression returns the possible next token positions. Merge
  // duplicate positions so ambiguous repetitions cannot multiply paths.
  accepts(rule, items) {
    let budget = 50000;
    const resolve = (name) => this.rule(name);
    function run(expr, a, pos, depth, last = false) {
      if (--budget < 0 || depth > 192)
        throw new RangeError("CSS match work limit");
      const x = a[pos],
        next = pos + 1;
      switch (expr.kind) {
        case "keywords":
          return x?.type === "Identifier" &&
            expr.values.has(x.name.toLowerCase())
            ? [next]
            : [];
        case "word":
          return x &&
            ((x.type === "Identifier" && x.name.toLowerCase() === expr.text) ||
              (x.type === "Operator" && x.value.trim() === expr.text))
            ? [next]
            : [];
        case "fn": {
          if (expr.name === "")
            return x?.type === "Parentheses" &&
              run(expr.child, x.children, 0, depth + 1, true).includes(
                x.children.length,
              )
              ? [next]
              : [];
          if (x?.type !== "Function" || x.name.toLowerCase() !== expr.name)
            return [];
          return run(expr.child, x.children, 0, depth + 1, true).includes(
            x.children.length,
          )
            ? [next]
            : [];
        }
        case "ref": {
          if (!x) return [];
          if (
            expr.min !== undefined &&
            (Number(x.value) < expr.min || Number(x.value) > expr.max)
          )
            return [];
          if (expr.name === "any-value" || expr.name === "declaration-value")
            return [a.length];
          const child = resolve(expr.name);
          if (!child) return terminal(expr.name, x) ? [next] : [];
          if (expr.name.endsWith("()") && x.type !== "Function") return [];
          return run(child, a, pos, depth + 1, last);
        }
        case "required":
          return run(expr.child, a, pos, depth + 1).filter((k) => k > pos);
        case "sequence": {
          let points = [pos];
          for (const piece of expr.parts) {
            const out = [];
            for (const start of points)
              union(out, run(piece, a, start, depth + 1));
            if (!out.length) return [];
            points = out;
          }
          return points;
        }
        case "|": {
          const out = [];
          // A whole-value alternative can succeed early. A prefix in a
          // sequence still needs every possible end position.
          for (const p of expr.parts) {
            const ends = run(p, a, pos, depth + 1, last);
            if (last && ends.includes(a.length)) return ends;
            union(out, ends);
          }
          return out;
        }
        case "repeat": {
          const out = expr.min ? [] : [pos];
          let points = [pos];
          for (
            let n = 1;
            points.length && n <= expr.max && n <= a.length - pos;
            n++
          ) {
            const found = [];
            for (let start of points) {
              if (expr.comma && n > 1) {
                if (a[start]?.value !== ",") continue;
                start++;
              }
              for (const end of run(expr.child, a, start, depth + 1))
                if (end > start && !found.includes(end)) found.push(end);
            }
            if (n >= expr.min) union(out, found);
            points = found;
          }
          return out;
        }
        case "||":
        case "&&": {
          const out = [],
            seen = new Set();
          const count = expr.parts.length;
          if (count > 24)
            throw new RangeError("Too many unordered alternatives");
          function take(at, mask) {
            const id = at * (1 << count) + mask;
            if (seen.has(id)) return;
            seen.add(id);
            const all = mask === (1 << count) - 1;
            if ((expr.kind === "||" ? at > pos : all) && !out.includes(at))
              out.push(at);
            if (all) return;
            for (let j = 0; j < count; j++)
              if (!(mask & (1 << j))) {
                for (const end of run(expr.parts[j], a, at, depth + 1)) {
                  if (end !== at || expr.kind === "&&")
                    take(end, mask | (1 << j));
                }
              }
          }
          take(pos, 0);
          return out;
        }
      }
    }
    return run(rule, items, 0, 0, true).includes(items.length);
  }
  check(key, input, property) {
    try {
      const rule = this.rule(key);
      const value =
        typeof input === "string" ? parse(input, { context: "value" }) : input;
      const tokens = value?.children;
      if (
        rule &&
        tokens?.length &&
        !unresolved(tokens) &&
        ((property &&
          tokens.length === 1 &&
          tokens[0].type === "Identifier" &&
          wide.test(tokens[0].name)) ||
          this.accepts(rule, tokens))
      )
        return { matched: { syntax: key, match: tokens }, error: null };
      return {
        matched: null,
        error: new SyntaxError("Invalid CSS value for " + key),
      };
    } catch (error) {
      if (!(error instanceof SyntaxError || error instanceof RangeError))
        throw error;
      return { matched: null, error };
    }
  }
  matchProperty(name, input) {
    let key = name.toLowerCase();
    if (!Object.hasOwn(this.properties, key))
      key = key.replace(/^-(?:moz|webkit|ms|o)-/, "");
    return this.check("'" + key + "'", input, true);
  }
  matchType(name, input) {
    return this.check(name, input, false);
  }
}
module.exports = { Lexer };
