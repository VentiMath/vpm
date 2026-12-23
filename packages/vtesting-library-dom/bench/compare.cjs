"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vtesting-library-dom",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = require("node:module").createRequire(
    root + "/" + fixture + "dom-control/package.json",
  )(upstream),
  candidate = require("../index.cjs");
const { JSDOM } = control("jsdom");
const { window } = new JSDOM(
  "<main><h2>Practice papers</h2><label for='q'>Search</label><input id='q'>" +
    Array.from(
      { length: 12 },
      (_, i) =>
        "<div><button>Paper " +
        i +
        "</button><span>Score " +
        i +
        "</span></div>",
    ).join("") +
    "</main>",
);
const container = window.document.querySelector("main");
const input = container.querySelector("input");
const tasks = [
  [
    "Button by role and name",
    (lib) => () =>
      lib.getByRole(container, "button", { name: "Paper 8" }).textContent,
  ],
  [
    "Exact text",
    (lib) => () => lib.getByText(container, "Score 7").textContent,
  ],
  [
    "Associated label",
    (lib) => () => lib.getByLabelText(container, "Search").id,
  ],
  [
    "Form change",
    (lib) => () =>
      lib.fireEvent.change(input, { target: { value: "round" } }) &&
      input.value,
  ],
  [
    "Scoped paper list",
    (lib) => () =>
      lib.within(container).queryAllByRole("button", { hidden: true }).length,
  ],
];
const cases = tasks.map(([name, fn]) => {
  const expected = fn(reference)();
  assert.ok(expected);
  return {
    name,
    make(line) {
      return fn(line === upstream ? reference : candidate);
    },
    validate(value) {
      assert.deepEqual(value, expected);
    },
  };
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
      "bench/compare.cjs",
      "PROVENANCE.json",
      fixture + "package-lock.json",
      ...[
        "queries.cjs",
        "events.cjs",
        "async.cjs",
        "../vdom-accessibility-api/index.cjs",
        "../vdom-accessibility-api/roles.cjs",
        "../../scripts/testing-library-conformance/dom-control/package-lock.json",
      ],
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
