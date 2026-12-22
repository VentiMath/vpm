"use strict";
const assert = require("node:assert/strict"),
  { directory } = require("./caller.cjs");
const t = require(directory("vcsstools-css-tokenizer"));
const candidate = require(directory("vcsstools-css-parser-algorithms"));
const parser = "@csstools/css-parser-algorithms";
const controls = [
  require("node:module").createRequire(__dirname + "/css-app/package.json")(
    parser,
  ),
  require(parser),
];
function view(api, input) {
  const errors = [];
  const lists = api.parseCommaSeparatedListOfComponentValues(input);
  const nodes = api.parseListOfComponentValues(input);
  const only = api.parseComponentValue(input, {
    onParseError: (e) => errors.push([e.message, e.sourceStart, e.sourceEnd]),
  });
  const trace = [];
  api.walk(
    nodes,
    ({ node, parent, state }, index) => {
      trace.push([
        index,
        parent.type,
        node.type,
        state.level++,
        api.sourceIndices(node),
        api.isWhiteSpaceOrCommentNode(node),
      ]);
    },
    { level: 0 },
  );
  return [
    JSON.stringify(nodes),
    api.stringify(lists),
    lists.map((group) => group.length),
    only?.type,
    errors,
    trace,
  ];
}
const atoms = [
  "10%",
  "-3.1e-2em",
  "1fr",
  "#6e21a3",
  '"comma, inside"',
  "url(sprite.svg#icon)",
  "/**/",
  "\n",
  "--chart",
  "\\72 ed",
  "unset",
  "",
  "inherit",
  "🧮",
];
const shapes = [
  ["calc(", ")"],
  ["rgb(", ")"],
  ["{", "}"],
  ["(", ")"],
  ["[", "]"],
  ["var(", ")"],
  ["min(", ")"],
  ["color-mix(", ")"],
];
let seed = 71;
function pick(list) {
  seed = (Math.imul(seed, 22695477) + 1) >>> 0;
  return list[(seed >>> 8) % list.length];
}
for (let round = 0; round < 1800; round++) {
  let css = pick(atoms);
  for (let i = 0; i < round % 6; i++) {
    const [start, end] = pick(shapes);
    css =
      start +
      css +
      pick([" ", ", ", "/**/", " + ", ":", ";", "\n"]) +
      pick(atoms) +
      end;
  }
  if (round % 3 === 0) css += "," + pick(atoms);
  if (round % 7 === 0) css = "," + css + ",";
  const input = t.tokenize({ css });
  const observed = view(candidate, input);
  assert.equal(observed[1], css);
  assert.deepEqual(observed, view(controls[1], input), css);
  const previous = view(controls[0], input);
  if (!css || css.endsWith(",")) {
    // The app's 4.0.0 loses the final empty component list.
    const expected = observed.slice();
    expected[1] = css.slice(0, -1);
    expected[2] = observed[2].slice(0, -1);
    assert.deepEqual(previous, expected, css);
  } else assert.deepEqual(previous, observed, css);
}
function editing(api) {
  const lists = api.parseCommaSeparatedListOfComponentValues(
    t.tokenize({ css: "rgb(1, 2, 3), /*fallback*/var(--fg,red)" }),
  );
  const make = (css) => api.parseListOfComponentValues(t.tokenize({ css }));
  const order = [];
  api.replaceComponentValues(lists, (n) => {
    order.push(n.toString());
    if (api.isCommentNode(n)) return [];
    if (String(n) === "red") return make("var(--alt,blue)");
  });
  const visited = [];
  api.walk(lists[0], ({ parent, node }, i) => {
    visited.push([i, node.type]);
    if (api.isWhitespaceNode(node)) parent.value.splice(i, 1);
  });
  return [api.stringify(lists), order, visited];
}
for (const control of controls) {
  assert.deepEqual(Object.keys(candidate).sort(), Object.keys(control).sort());
  assert.deepEqual(editing(candidate), editing(control));
  const input = t.tokenize({ css: "f([2" });
  const unclosed = control.parseComponentValue(input);
  assert.throws(() => unclosed.toString(), TypeError);
  const recovered = candidate.parseComponentValue(input);
  assert.equal(recovered.toString(), "f([2");
  assert.deepEqual(candidate.sourceIndices(recovered), [0, 3]);
}
console.log(
  "1,800 component trees per version, sibling removal, replacements and incomplete nesting passed",
);
require("./css-style-caller.cjs")("pair");
