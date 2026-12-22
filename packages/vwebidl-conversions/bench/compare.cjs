"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "webidl-conversions",
  vpm = "vwebidl-conversions";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "DOMString arguments",
    make(line) {
      const c = load(line),
        inputs = [
          "href",
          "aria-label",
          "class",
          "disabled",
          "tabindex",
          "data-review",
          "value",
          "role",
        ];
      const options = { globals: globalThis, context: "Argument 1" };
      let i = 0;
      return () => c.DOMString(inputs[i++ & 7], options);
    },
    validate(value) {
      assert.equal(typeof value, "string");
      assert.ok(value.length);
    },
  },
  {
    name: "DOM argument batch (17 strings and one boolean)",
    make(line) {
      const c = load(line),
        fields = [
          "id",
          "review",
          "class",
          "note",
          "title",
          "Statement",
          "role",
          "link",
          "aria-label",
          "Read",
          "href",
          "/contests",
          "target",
          "_self",
          "tabindex",
          0,
          "hidden",
        ];
      const options = { globals: globalThis, context: "Argument 2" };
      let i = 0;
      return () => {
        let size = 0;
        for (let j = 0; j < fields.length; j++)
          size += c.DOMString(fields[j], options).length;
        return size + Number(c.boolean((++i & 1) === 0, options));
      };
    },
    validate(value) {
      assert.ok(value === 92 || value === 93, String(value));
    },
  },
  {
    name: "USVString URL repair",
    make(line) {
      const c = load(line),
        urls = ["/a/\ud800", "/b/\udc00", "/c/π", "/d/é"];
      let i = 0;
      return () => c.USVString(urls[i++ & 3]);
    },
    validate(value) {
      assert.match(value, /^\/[abcd]\/[πé�]$/u);
    },
  },
  {
    name: "Unsigned long argument",
    make(line) {
      const c = load(line),
        values = [4, 48, 300, -1, 0, 17, 42, 2 ** 32 + 5];
      let i = 0;
      return () => c["unsigned long"](values[i++ & 7]);
    },
    validate(value) {
      assert.ok(Number.isInteger(value) && value >= 0 && value < 2 ** 32);
    },
  },
  {
    name: "jsdom attribute round trip",
    make(line) {
      const ref = control.resolve(upstream);
      control(upstream);
      if (line === vpm) require.cache[ref].exports = load(line);
      const { JSDOM } = control("jsdom");
      const el = new JSDOM("<a>Review</a>").window.document.querySelector("a");
      let i = 0;
      return () => {
        el.setAttribute("aria-label", i++ & 1 ? "Review" : "Read");
        return el.getAttribute("aria-label");
      };
    },
    validate(value) {
      assert.ok(value === "Read" || value === "Review");
    },
  },
];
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
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
