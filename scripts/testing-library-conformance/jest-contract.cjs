"use strict";
const assert = require("node:assert/strict");
const { isDeepStrictEqual } = require("node:util");
const { createRequire } = require("node:module");
const { JSDOM } = require("jsdom");
const { directory } = require("./caller.cjs");
const candidate = require(
  directory("vtesting-library-jest-dom") + "/matchers.cjs",
);
const controls = [
  require("@testing-library/jest-dom/matchers"),
  createRequire(__dirname + "/current/package.json")(
    "@testing-library/jest-dom/matchers",
  ),
];
const identity = (value) => value;
const context = {
  equals: isDeepStrictEqual,
  utils: {
    matcherHint: identity,
    stringify: JSON.stringify,
    printExpected: JSON.stringify,
    printReceived: JSON.stringify,
    EXPECTED_COLOR: identity,
    RECEIVED_COLOR: identity,
  },
};
let total = 0;
const used = new Set();
function compare(name, args, isNot = false) {
  const ctx = { ...context, isNot };
  const result = candidate[name].call(ctx, ...args);
  for (const control of controls) {
    const baseline = control[name].call(ctx, ...args);
    assert.equal(
      result.pass,
      baseline.pass,
      name + " " + JSON.stringify(args.slice(1)) + " negated=" + isNot,
    );
    total++;
  }
  assert.match(result.message(), /Received/);
  used.add(name);
  return result.pass;
}
const { window: w } = new JSDOM(
  `<body>
<a class="result selected" href="/apps/contests/usamo/winners/1997">USAMO 1997:   Winner, #8</a>
<svg viewBox="0 0 16 16"></svg>
<div id="blank"><!--placeholder--></div>
<form id="registration">
<input name="grade[0]" type="number" value="8">
<input name="empty" type="number">
<input name="email" value="example@test.invalid">
<input name="group" type="radio" value="a"><input name="group" type="radio" value="b" checked>
<input name="waiver" type="checkbox" checked>
<input name="subjects" type="checkbox" value="geometry" checked><input name="subjects" type="checkbox" value="algebra" checked>
<select name="years" multiple><option selected>2024</option><option>2025</option><option selected>2026</option></select>
</form></body>`,
  { url: "https://example.com/" },
);
const { window: frame } = new JSDOM("<button>Join</button>");
try {
  const d = w.document,
    a = d.querySelector("a"),
    svg = d.querySelector("svg"),
    foreign = frame.document.querySelector("button");
  const links = [
    "/apps/contests/usamo/winners/1997",
    "https://example.com/imo",
    "/apps/contests/people/314000020",
  ];
  assert.notEqual(a.href, links[0]);
  for (const href of links) {
    a.setAttribute("href", href);
    assert.equal(compare("toHaveAttribute", [a, "href", href]), true);
    assert.equal(compare("toHaveAttribute", [a, "href", href + "/"]), false);
  }
  for (const node of [a, svg, foreign]) {
    for (const key of [
      "title",
      "data-result",
      "class",
      "lang",
      "id",
      "aria-label",
      "href",
    ]) {
      const values = [
        undefined,
        "",
        "0",
        "false",
        "a&b",
        "a\nb",
        "'quoted'",
        "π🧩",
        "1997",
        "person/12",
      ];
      for (const value of values) {
        if (value === undefined) node.removeAttribute(key);
        else node.setAttribute(key, value);
        for (const expected of [...values, null, 0, false])
          compare("toHaveAttribute", [node, key, expected]);
        compare("toHaveAttribute", [node, key], true);
      }
    }
  }
  compare("toHaveAttribute", [svg, "viewBox", "0 0 16 16"]);
  compare("toHaveAttribute", [svg, "viewbox"]);
  const detached = a.cloneNode(true);
  for (const node of [a, foreign, detached]) {
    compare("toBeInTheDocument", [node]);
    compare("toHaveFocus", [node]);
    compare("toContainElement", [d.body, node]);
  }
  compare("toContainElement", [d.body, null]);
  compare("toBeInTheDocument", [null], true);
  const blank = d.querySelector("#blank");
  compare("toBeEmptyDOMElement", [blank]);
  blank.append(" ");
  compare("toBeEmptyDOMElement", [blank]);
  const inner = blank
    .attachShadow({ mode: "open" })
    .appendChild(d.createElement("i"));
  compare("toBeInTheDocument", [inner]);
  a.focus();
  assert.equal(compare("toHaveFocus", [a]), true);
  const fragment = d.createDocumentFragment();
  fragment.append("one\u00a0two");
  for (const node of [a, a.firstChild, fragment, blank.firstChild]) {
    for (const text of [
      "",
      "Winner",
      /Winner, #8/,
      "one two",
      "no",
      "1997:   Winner",
    ]) {
      for (const normalizeWhitespace of [true, false])
        compare("toHaveTextContent", [node, text, { normalizeWhitespace }]);
    }
  }
  a.className = "result selected";
  for (const args of [
    ["result"],
    ["result selected"],
    ["selected", "result", { exact: true }],
    ["result", { exact: true }],
    ["res"],
    [/^res/],
    ["winner", /res/],
    [],
  ]) {
    for (const invert of [false, true])
      compare("toHaveClass", [a, ...args], invert);
  }
  const form = d.querySelector("form");
  for (const values of [
    { "grade[0]": 8 },
    { empty: null },
    { email: "example@test.invalid" },
    { group: "b", waiver: true },
    { subjects: ["algebra", "geometry"] },
    { years: ["2026", "2024"] },
    { years: ["2024"] },
    { group: "none" },
    { missing: undefined },
    { missing: "oops" },
    { waiver: false },
    {},
  ])
    compare("toHaveFormValues", [form, values]);
  assert.deepEqual([...used].sort(), Object.keys(candidate).sort());

  // Direct names cover punctuation and external associated fields with no selector parsing.
  for (const key of ['one"two', "a\\b", "🐈", "__proto__", "hasOwnProperty"]) {
    const field = d.createElement("input");
    field.setAttribute("form", form.id);
    field.name = key;
    field.value = "registered";
    d.body.appendChild(field);
    assert.equal(
      candidate.toHaveFormValues.call(context, form, { [key]: "registered" })
        .pass,
      true,
    );
  }
  const regex = /Win/g;
  regex.lastIndex = 3;
  assert.equal(candidate.toHaveTextContent.call(context, a, regex).pass, true);
  assert.equal(regex.lastIndex, 3);
  assert.throws(
    () => candidate.toHaveClass.call(context, a, /result/, { exact: true }),
    /literal/,
  );
  console.log(
    total +
      " comparisons with Jest DOM 6.9.1 and 8.0.0 across " +
      used.size +
      " matchers",
  );
} finally {
  w.close();
  frame.close();
}
