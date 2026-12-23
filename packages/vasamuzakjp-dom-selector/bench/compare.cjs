"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vasamuzakjp-dom-selector",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = require("node:module").createRequire(
    root + "/" + fixture + "selector-current/package.json",
  )(upstream),
  candidate = require("../index.cjs");
const { window } = new (control("jsdom").JSDOM)(
  '<!doctype html><main><section class="grid" dir="rtl">' +
    Array.from(
      { length: 42 },
      (_, i) =>
        '<button data-day="' +
        i +
        '" class="day"' +
        (i % 4 === 0 ? " disabled" : "") +
        "><span>" +
        i +
        "</span></button>",
    ).join("") +
    '</section><input dir="auto" value="(12) مسائل الرياضيات"></main>',
);
const doc = window.document,
  button = doc.querySelector('[data-day="15"]'),
  page = Array.from(doc.getElementsByTagName("*")),
  main = doc.querySelector("main"),
  number = button.firstElementChild;
function setup(run) {
  return (api) => {
    const selector = new api.DOMSelector(window, doc);
    return () => run(selector);
  };
}
const tasks = [
  [
    "Style hit",
    setup((s) => s.check("button.day:not([disabled])", button).match),
  ],
  [
    "Style miss",
    setup((s) => !s.check(".calendar-toolbar:focus-visible", button).match),
  ],
  [
    "Direction rule across page",
    setup((s) => {
      let rtl = 0;
      for (const node of page)
        if (s.check("[dir]:dir(rtl), bdi:dir(rtl)", node).match) rtl++;
      return rtl;
    }),
  ],
  ["Closest ancestor", setup((s) => s.closest("main", number) === main)],
  [
    "First calendar day",
    setup((s) => s.querySelector('button[data-day="15"]', main) === button),
  ],
  [
    "Enabled days",
    setup((s) => s.querySelectorAll(".day:not([disabled])", main).length),
  ],
  [
    "Accessible controls",
    setup(
      (s) => s.querySelectorAll('button,input,[role="button"]', doc).length,
    ),
  ],
  [
    "Clear and recheck",
    setup((s) => {
      s.clear();
      return s.matches("button.day", button);
    }),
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
      fixture + "selector-current/package-lock.json",
      "../vbidi-js/index.cjs",
      "../vbidi-js/classes.json",
      "../vasamuzakjp-nwsapi/index.cjs",
      "../vcss-tree/syntax.cjs",
      "../vcsstools-css-tokenizer/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
