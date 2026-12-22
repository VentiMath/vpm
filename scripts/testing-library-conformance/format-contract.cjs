"use strict";
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { directory } = require("./caller.cjs");
const { build, verify } = require("./format-check.cjs");
const candidate = require(directory("vpretty-format") + "/index.cjs");
const pinned = require("pretty-format"),
  current = require("format-current");
const doc = new JSDOM("<!doctype html><main></main>");
try {
  const document = doc.window.document;
  const run = (useVpm) =>
    new Function("document", build(useVpm) + "\nreturn observe(document);")(
      document,
    );
  verify(run(false), run(true));
  const form = document.querySelector("form");
  const frag = document.createDocumentFragment();
  frag.append(form.cloneNode(true));
  const cyclic = { ok: true };
  cyclic.path = [cyclic];
  const samples = [
    form,
    form.attributes,
    form.elements,
    form.dataset,
    form.children,
    form.childNodes,
    document.body,
    document.createTextNode("A > B < C"),
    frag,
    document.createComment("hi <>"),
    document.createElement("input"),
    document.querySelector("svg"),
    [
      0,
      -0,
      NaN,
      Infinity,
      'a\tb\n\\c"e',
      true,
      false,
      null,
      undefined,
      24n,
      Symbol("abc"),
    ],
    new Error("bad value"),
    /pat[ab]/gi,
    new Date(0),
    new Uint8Array([3, 4, 5]),
    [, 3, 4],
    new Map([
      ["abc", 1],
      ["def", [2]],
    ]),
    new Set([1, 2]),
    { z: { x: 1 }, b: "ok" },
    cyclic,
    {
      toJSON() {
        return ["one", "two"];
      },
    },
    function named() {},
  ];
  let count = 0;
  for (const ref of [pinned, current]) {
    const options = [
      {},
      { highlight: true },
      { min: true, highlight: true },
      { indent: 4 },
      { indent: 0 },
      { maxDepth: 0 },
      { maxDepth: 1 },
      {
        printBasicPrototype: false,
        printFunctionName: false,
        escapeRegex: true,
      },
      { highlight: true, theme: { prop: "blue", tag: "bold" } },
      { escapeString: false },
    ];
    if (ref === current)
      options.push({ maxWidth: 1 }, { maxWidth: 0, min: true });
    for (const opts of options)
      for (const value of samples) {
        const render = (p) =>
          p.format(value, {
            plugins: [p.plugins.DOMElement, p.plugins.DOMCollection],
            ...opts,
          });
        assert.equal(
          render(candidate),
          render(ref),
          String(value?.constructor?.name) + " " + JSON.stringify(opts),
        );
        count++;
      }
    const attr = (value, c, pad, depth, refs, print) =>
      print(value.text, c, pad, depth, refs);
    const custom = { test: (x) => Boolean(x?.display), serialize: attr };
    const opts = { plugins: [custom] };
    const record = { title: { display: true, text: "custom" } };
    assert.equal(candidate.format(record, opts), ref.format(record, opts));
  }
  console.log(
    count,
    "direct comparisons plus 49 prettyDOM results, five collections and two missing-control diagnostics agree.",
  );
} finally {
  doc.window.close();
}
