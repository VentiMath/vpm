"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict"),
  path = require("node:path");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  path.join(root, fixture, "package.json"),
);
const shell = "<!DOCTYPE html><html><body></body></html>";
const part =
  '<article><p>Which of the following?</p><ol><li>A &amp; B<li>C</ol><svg viewBox="0 0 2 2"><path d="M0 1"/></svg></article>';
const expected =
  '<article><p>Which of the following?</p><ol><li>A &amp; B</li><li>C</li></ol><svg viewBox="0 0 2 2"><path d="M0 1"></path></svg></article>';
function load(line) {
  return line === "parse5" ? control(line) : require("../index.cjs");
}
const cases = [
  {
    name: "Empty document",
    make(line) {
      const p = load(line);
      return () => p.parse(shell);
    },
    validate(doc) {
      assert.equal(doc.childNodes[1].childNodes[1].tagName, "body");
    },
  },
  {
    name: "Question fragment",
    make(line) {
      const p = load(line);
      return () => p.parseFragment(part);
    },
    validate(f) {
      assert.equal(
        f.childNodes[0].childNodes[2].namespaceURI,
        "http://www.w3.org/2000/svg",
      );
    },
  },
  {
    name: "Serialize 12 questions",
    make(line) {
      const p = load(line),
        f = p.parseFragment(part.repeat(12));
      return () => Buffer.byteLength(p.serialize(f));
    },
    validate(s) {
      assert.equal(s, Buffer.byteLength(expected.repeat(12)));
    },
  },
  {
    name: "jsdom innerHTML round trip",
    make(line) {
      const parser = load(line);
      if (line !== "parse5") {
        control("parse5");
        require.cache[control.resolve("parse5")].exports = parser;
      }
      const win = new (control("jsdom").JSDOM)(shell).window,
        body = win.document.body;
      return () => {
        body.innerHTML = part;
        return body.innerHTML;
      };
    },
    validate(s) {
      assert.equal(s, expected);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "parse5",
    vpm: "vparse5",
    cases,
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "read.cjs",
      "build.cjs",
      "tree.cjs",
      "bench/compare.cjs",
      "../ventities/index.cjs",
      "../ventities/escape.cjs",
      "../ventities/decode.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
