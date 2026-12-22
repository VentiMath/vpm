"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "whatwg-mimetype",
  vpm = "vwhatwg-mimetype";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  ["HTML window", "text/html"],
  ["XML and charset", "application/xhtml+xml; charset=UTF-8"],
  ["Quoted fields", 'Text/Plain; Charset="utf-8";filename="test; 1.pdf"'],
].map(([name, input], i) => ({
  name,
  make(line) {
    const C = load(line);
    return i === 2 ? () => String(new C(input)) : () => new C(input);
  },
  validate(value) {
    if (i === 0) assert.ok(value.isHTML());
    if (i === 1) {
      assert.ok(value.isXML());
      assert.equal(value.parameters.get("charset"), "UTF-8");
    }
    if (i === 2)
      assert.equal(value, 'text/plain;charset=utf-8;filename="test; 1.pdf"');
  },
}));
cases.push({
  name: "SVG data URL",
  make(line) {
    const r = require("node:module").createRequire(
      control.resolve("data-urls"),
    );
    r(upstream);
    if (line === vpm) require.cache[r.resolve(upstream)].exports = load(line);
    const parse = control("data-urls");
    const input = "data:image/svg+xml;charset=UTF-8,%3Csvg/%3E";
    assert.ok(
      parse(input).mimeType instanceof
        (line === vpm ? load(line) : r(upstream).MIMEType),
    );
    return () => parse(input);
  },
  validate(result) {
    assert.equal(result.mimeType.essence, "image/svg+xml");
    assert.equal(result.body.length, 6);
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
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
