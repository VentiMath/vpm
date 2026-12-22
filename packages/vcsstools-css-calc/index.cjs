"use strict";
const {
  mutateUnit,
  tokenize,
  TokenType,
  isTokenNumeric,
} = require("vcsstools-css-tokenizer");
const {
  parseListOfComponentValues,
  TokenNode,
  sourceIndices,
  stringify,
} = require("vcsstools-css-parser-algorithms");
const {
  Number: Num,
  Percentage,
  Dimension,
  Delim,
  Comma,
  Ident,
  OpenParen,
} = TokenType;
const mathFunctionNames = new Set(
  "calc min max clamp hypot abs sign round rem mod pow log exp sqrt sin cos tan asin acos atan atan2".split(
    " ",
  ),
);
const ParseErrorMessage = {
  UnexpectedAdditionOfDimensionOrPercentageWithNumber:
    "Unexpected addition of a dimension or percentage with a number.",
  UnexpectedSubtractionOfDimensionOrPercentageWithNumber:
    "Unexpected subtraction of a dimension or percentage with a number.",
};
class ParseError extends Error {
  constructor(message, start, end) {
    super(message);
    this.name = "ParseError";
    this.sourceStart = start;
    this.sourceEnd = end;
  }
}
class ParseErrorWithComponentValues extends ParseError {
  constructor(message, nodes) {
    super(message, ...sourceIndices(nodes));
    this.componentValues = nodes;
  }
}
// Factors are expressed in the first unit of each dimension. A relative
// length has no conversion factor without a particular element or viewport.
const scales = new Map();
for (const row of [
  {
    px: 1,
    in: 96,
    cm: 96 / 2.54,
    mm: 96 / 25.4,
    q: 96 / 101.6,
    pt: 4 / 3,
    pc: 16,
  },
  { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 },
  { s: 1, ms: 0.001 },
  { hz: 1, khz: 1000 },
]) {
  const base = Object.keys(row)[0];
  for (const [unit, factor] of Object.entries(row))
    scales.set(unit, { factor, base });
}
function convert(q, unit) {
  if (q.unit === unit) return q.n;
  if (!q.unit || !unit) return;
  const from = q.unit.toLowerCase(),
    to = unit.toLowerCase();
  if (from === to) return q.n;
  const a = scales.get(from),
    b = scales.get(to);
  if (a && b && a.base === b.base) return (q.n * a.factor) / b.factor;
}
function value(
  n,
  unit = "",
  decimal = !Number.isInteger(n),
  literal = undefined,
) {
  return { n, unit, decimal, literal };
}
const constants = new Map([
  ["e", Math.E],
  ["pi", Math.PI],
  ["infinity", Infinity],
  ["-infinity", -Infinity],
  ["nan", NaN],
]);
function numeric(token) {
  const data = token[4];
  return value(
    data.value,
    token[0] === Percentage ? "%" : (data.unit ?? ""),
    data.type === "number",
    token,
  );
}
function atom(node, work) {
  if (node.type !== "token") return work.solved.get(node);
  const token = node.value;
  if (isTokenNumeric(token)) return numeric(token);
  if (token[0] !== Ident) return;
  const key = token[4].value;
  let replacement = work.options.globals?.get(key);
  if (typeof replacement === "string") {
    const expanded = tokenize({ css: replacement.trim() });
    if (expanded.length !== 2) return;
    replacement = expanded[0];
  }
  if (replacement !== undefined)
    return isTokenNumeric(replacement) ? numeric(replacement) : undefined;
  const n = constants.get(key.toLowerCase());
  if (n !== undefined) return value(n);
}
function combine(left, op, right, work, parts) {
  let n,
    unit = left.unit;
  if (op === "*" || op === "/") {
    if (right.unit && (op === "/" || left.unit)) return;
    n = op === "*" ? left.n * right.n : left.n / right.n;
    unit = left.unit || right.unit;
  } else {
    const b = convert(right, unit);
    if (b === undefined) {
      if (work.options.onParseError && !!unit !== !!right.unit) {
        const msg =
          op === "+"
            ? ParseErrorMessage.UnexpectedAdditionOfDimensionOrPercentageWithNumber
            : ParseErrorMessage.UnexpectedSubtractionOfDimensionOrPercentageWithNumber;
        work.options.onParseError(
          new ParseErrorWithComponentValues(msg, parts),
        );
      }
      return;
    }
    n = op === "+" ? left.n + b : left.n - b;
  }
  return value(n, unit, left.decimal || right.decimal || !Number.isInteger(n));
}
// Finish products before adding them to the running sum. Parenthesized
// expressions have already been evaluated by the bottom-up traversal.
function arithmetic(parts, work) {
  let sum, add, product;
  if (!parts.length || !(parts.length % 2)) return;
  for (let i = 0; i < parts.length; i += 2) {
    const q = atom(parts[i], work);
    if (!q) return;
    if (!i) {
      product = q;
      continue;
    }
    const op = parts[i - 1].value;
    if (op?.[0] !== Delim) return;
    const symbol = op[1];
    if (symbol === "+" || symbol === "-") {
      sum = sum ? combine(sum, add, product, work, parts) : product;
      if (!sum) return;
      add = symbol;
      product = q;
    } else if (symbol === "*" || symbol === "/") {
      product = combine(product, symbol, q, work, parts);
      if (!product) return;
    } else return;
  }
  return sum ? combine(sum, add, product, work, parts) : product;
}
function comparable(args, unit) {
  const values = [];
  for (const arg of args) {
    const converted = convert(arg, unit);
    if (converted === undefined) return;
    values.push(converted);
  }
  return values;
}
function evaluate(name, groups, work) {
  if (name === "calc")
    return groups.length === 1 ? arithmetic(groups[0], work) : undefined;
  let rounding = "nearest";
  if (name === "round" && groups[0].length === 1) {
    const mode = groups[0][0].value;
    if (mode?.[0] === Ident) {
      rounding = mode[4].value.toLowerCase();
      groups.shift();
    }
  }
  const args = [];
  for (let i = 0; i < groups.length; i++) {
    const part = groups[i];
    if (
      name === "clamp" &&
      i !== 1 &&
      part.length === 1 &&
      part[0].value?.[0] === Ident &&
      part[0].value[4].value.toLowerCase() === "none"
    ) {
      args.push(null);
      continue;
    }
    const q = arithmetic(part, work);
    if (!q || (q.unit === "%" && !work.options.rawPercentages)) return;
    args.push(q);
  }
  const count = args.length;
  if (name === "clamp") {
    if (count !== 3) return;
    const unit = (args[0] ?? args[1]).unit,
      n = convert(args[1], unit);
    if (n === undefined) return;
    const low = args[0] ? convert(args[0], unit) : -Infinity,
      high = args[2] ? convert(args[2], unit) : Infinity;
    if (low !== undefined && high !== undefined)
      return value(Math.max(low, Math.min(high, n)), unit);
    return;
  }
  if (!count) return;
  const { n, unit } = args[0];
  if (name === "sin" || name === "cos" || name === "tan") {
    if (count !== 1) return;
    const rad = unit ? convert(args[0], "rad") : n;
    if (rad !== undefined) return value(Math[name](rad));
    return;
  }
  if (name === "asin" || name === "acos" || name === "atan")
    return !unit && count === 1 ? value(Math[name](n), "rad") : undefined;
  if (name === "sign" && count === 1) return value(Math.sign(n));
  if (name === "abs" && count === 1) return value(Math.abs(n), unit);
  if (name === "sqrt" || name === "exp")
    return !unit && count === 1 ? value(Math[name](n)) : undefined;
  if (name === "log" || name === "pow") {
    if (unit || args[1]?.unit) return;
    if (name === "log" && count === 1) return value(Math.log(n));
    if (count === 2)
      return value(
        name === "log"
          ? Math.log(n) / Math.log(args[1].n)
          : Math.pow(n, args[1].n),
      );
    return;
  }
  const nums = comparable(args, unit);
  if (!nums) return;
  const b = nums[1];
  if (name === "min" || name === "max") {
    let best = n;
    for (let i = 1; i < count; i++) best = Math[name](best, nums[i]);
    return value(best, unit);
  }
  if (name === "hypot") {
    let magnitude = 0;
    for (const v of nums) magnitude = Math.hypot(magnitude, v);
    return value(magnitude, unit);
  }
  if (name === "atan2" && count === 2) return value(Math.atan2(n, b), "rad");
  if (name === "rem" && count === 2) return value(n % b, unit);
  if (name === "mod" && count === 2) {
    const rem = n % b;
    return value(rem && Math.sign(rem) !== Math.sign(b) ? rem + b : rem, unit);
  }
  if (name === "round" && (count === 2 || (count === 1 && !unit))) {
    const step = b ?? 1;
    if (step === 0) return value(NaN, unit);
    const apply =
      rounding === "up"
        ? Math.ceil
        : rounding === "down"
          ? Math.floor
          : rounding === "to-zero"
            ? Math.trunc
            : rounding === "nearest"
              ? Math.round
              : undefined;
    if (apply) return value(apply(n / Math.abs(step)) * Math.abs(step), unit);
  }
}
function digits(n, precision) {
  if (Object.is(n, -0)) return "-0";
  if (!precision || Number.isInteger(n) || Math.abs(n) < 1e-6) return String(n);
  return String(Number(n.toFixed(precision)));
}
function output(q, groups, node, name, work) {
  const opts = work.options;
  const scale = opts.toCanonicalUnits && scales.get(q.unit.toLowerCase());
  if (scale && scale.factor !== 1) q = value(q.n * scale.factor, scale.base);
  const { n, unit, literal } = q;
  // Decoded dimension units can collide with exponent notation or include
  // punctuation. Ask the tokenizer to serialize unusual names as identifiers.
  let suffix = unit;
  if (unit && unit !== "%" && !/^[a-zA-Z]+$/.test(unit)) {
    const temp = [Dimension, "", 0, 0, { value: 1 }];
    mutateUnit(temp, unit);
    suffix = temp[1].slice(1);
  }
  const finite = Number.isFinite(n);
  if (!finite && !opts.censorIntoStandardRepresentableValues) {
    const symbol = Number.isNaN(n) ? "NaN" : n < 0 ? "-infinity" : "infinity";
    const text = "calc(" + symbol + (unit ? " * 1" + suffix : "") + ")";
    const special = parseListOfComponentValues(
      tokenize({ css: opts.calcWrapper ? "calc(" + text + ")" : text }),
    )[0];
    work.solved.set(special, q);
    return special;
  }
  const raw =
    literal && Number.isInteger(n)
      ? literal[1]
      : digits(n, opts.precision ?? 13) + suffix;
  const tokenType = unit === "%" ? Percentage : unit ? Dimension : Num;
  const data = { value: n, signCharacter: literal?.[4].signCharacter };
  if (tokenType !== Percentage) data.type = q.decimal ? "number" : "integer";
  if (tokenType === Dimension) data.unit = unit;
  const [start, end] =
    name === "calc"
      ? sourceIndices(groups[0])
      : [node.name[2], node.endToken[3]];
  const result = new TokenNode([tokenType, raw, start, end, data]);
  if (!opts.calcWrapper) return result;
  const wrapped = parseListOfComponentValues(
    tokenize({ css: "calc(" + raw + ")" }),
  )[0];
  wrapped.value = [result];
  work.solved.set(wrapped, q);
  return wrapped;
}
function reduce(node, work) {
  const fn = node.type === "function";
  if (!fn && node.startToken[0] !== OpenParen) return;
  const name = fn ? node.getName().toLowerCase() : "calc";
  if (!mathFunctionNames.has(name)) return;
  const groups = [[]];
  for (const child of node.value) {
    if (child.type === "comment" || child.type === "whitespace") continue;
    if (child.type === "token" && child.value[0] === Comma) groups.push([]);
    else groups[groups.length - 1].push(child);
  }
  const q = evaluate(name, groups, work);
  if (!q) return;
  if (!fn) {
    work.solved.set(node, q);
    return;
  }
  return output(q, groups, node, name, work);
}
function calcFromComponentValues(lists, options = {}) {
  const work = { options, solved: new WeakMap() };
  for (const list of lists) {
    const stack = [{ children: list, i: 0 }];
    while (stack.length) {
      const frame = stack[stack.length - 1];
      if (frame.i < frame.children.length) {
        const item = frame.children[frame.i++];
        if (item.type === "function" || item.type === "simple-block")
          stack.push({ children: item.value, i: 0, item });
        continue;
      }
      stack.pop();
      if (!frame.item) continue;
      const result = reduce(frame.item, work);
      if (result) {
        const parent = stack[stack.length - 1];
        parent.children[parent.i - 1] = result;
      }
    }
  }
  return lists;
}
function calc(css, options) {
  if (!css.includes("(")) return css;
  const list = parseListOfComponentValues(tokenize({ css }));
  return stringify(calcFromComponentValues([list], options));
}
module.exports = {
  calc,
  calcFromComponentValues,
  mathFunctionNames,
  ParseError,
  ParseErrorWithComponentValues,
  ParseErrorMessage,
};
