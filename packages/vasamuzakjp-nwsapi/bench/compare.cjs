"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vasamuzakjp-nwsapi",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");
const { window } = new (control("jsdom").JSDOM)(
  "<!doctype html><main><section class=calendar>" +
    Array.from(
      { length: 42 },
      (_, i) =>
        '<button class="day" data-date="' +
        i +
        '"><span>' +
        i +
        "</span></button>",
    ).join("") +
    "</section><table><tbody>" +
    "<tr><td><math><annotation>n</annotation></math></td></tr>".repeat(12) +
    "</tbody></table></main>",
);
const env = { document: window.document, DOMException: window.DOMException },
  host = env.document.querySelector("main"),
  day = env.document.querySelector(".day"),
  label = day.firstElementChild;
function setup(op) {
  return (library) => {
    const engine = library(env);
    engine.configure({ LOGERRORS: false });
    return () => op(engine);
  };
}
const tasks = [
  [
    "Calendar style match",
    setup((e) => e.match("button.day:not([disabled])", day)),
  ],
  ["Unrelated style", setup((e) => !e.match(".unrelated-section", day))],
  ["Closest day", setup((e) => e.closest("button[data-date]", label) === day)],
  [
    "Toolbar buttons",
    setup((e) => e.select('*[role~="button"],input,button', host).length),
  ],
  ["Table math", setup((e) => e.select("tbody td annotation", host).length)],
  ["Calendar cells", setup((e) => e.select(".day", host).length)],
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
      "../vcss-tree/syntax.cjs",
      "../vcsstools-css-tokenizer/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
