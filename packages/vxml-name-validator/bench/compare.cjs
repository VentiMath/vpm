"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "xml-name-validator",
  vpm = "vxml-name-validator";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === vpm ? require("../index.cjs") : control(upstream);
const cases = [
  [
    "DOM names",
    "name",
    [
      "class",
      "transform",
      "div",
      "data-direction",
      "fill",
      "span",
      "x",
      "class",
    ],
  ],
  [
    "Qualified names",
    "qname",
    ["style", "g", "text", "path", "type", "checked", "mrow", "xlink:href"],
  ],
  [
    "Unicode and invalid names",
    "qname",
    ["m:𝔭", "x\u0300", "aria:値", "a:b:c", "x:0", ":svg", "字段", "a💬"],
  ],
].map(([name, key, inputs], row) => ({
  name,
  make(line) {
    const check = load(line)[key];
    assert.deepEqual(
      inputs.map(check),
      row === 2
        ? [true, true, true, false, false, false, true, true]
        : inputs.map(() => true),
    );
    let i = 0;
    return () => check(inputs[i++ & 7]);
  },
  validate(value) {
    assert.equal(typeof value, "boolean");
    if (row < 2) assert.equal(value, true);
  },
}));
cases.push({
  name: "jsdom SVG group and attributes",
  make(line) {
    control(upstream);
    require.cache[control.resolve(upstream)].exports = load(line);
    const d = new (control("jsdom").JSDOM)().window.document;
    return () => {
      const el = d.createElementNS("http://www.w3.org/2000/svg", "g");
      el.setAttribute("transform", "translate(1,2)");
      el.setAttribute("fill", "currentColor");
      return el;
    };
  },
  validate(el) {
    assert.equal(el.localName, "g");
    assert.equal(el.getAttribute("fill"), "currentColor");
    assert.equal(el.getAttribute("transform"), "translate(1,2)");
  },
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "caller.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
