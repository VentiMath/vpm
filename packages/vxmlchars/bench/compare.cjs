"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "xmlchars",
  vpm = "vxmlchars";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line, i) =>
  line === upstream
    ? control(upstream + "/" + paths[i])
    : require("vxmlchars/" + paths[i]);
const paths = ["xml/1.0/ed5", "xml/1.1/ed2", "xmlns/1.0/ed3"];
const cases = [
  {
    name: "SVG attribute characters",
    make(line) {
      const { isNameChar } = load(line, 0);
      const points = Array.from(
        "xmlns:viewBox:stroke-width:data-vlx:color:opacity:font-size",
        (c) => c.codePointAt(0),
      );
      return () => {
        let total = 0;
        for (let i = 0; i < points.length; i++)
          if (isNameChar(points[i])) total++;
        return total;
      };
    },
    validate(v) {
      assert.equal(
        v,
        "xmlns:viewBox:stroke-width:data-vlx:color:opacity:font-size".length,
      );
    },
  },
  {
    name: "Unicode local names",
    make(line) {
      const { isNCNameStartChar, isNCNameChar } = load(line, 2);
      const starts = [65, 0x3c0, 0x4e00, 0x1d49c, 58, 48, 0x300, 0xb7];
      return () => {
        let n = 0;
        for (const x of starts)
          n += Number(isNCNameStartChar(x)) + Number(isNCNameChar(x));
        return n;
      };
    },
    validate(v) {
      assert.equal(v, 11);
    },
  },
  {
    name: "XML name pattern",
    make(line) {
      const { NAME_RE } = load(line, 0),
        names = ["svg", "𐀀:property", "stroke-width", "a\u0301"];
      let i = 0;
      return () => NAME_RE.test(names[i++ & 3]);
    },
    validate(v) {
      assert.equal(v, true);
    },
  },
  {
    name: "saxes SVG with 42 paths",
    make(line) {
      for (const [i, path] of paths.entries()) {
        const key = upstream + "/" + path;
        control(key);
        if (line === vpm)
          require.cache[control.resolve(key)].exports = load(line, i);
      }
      const { SaxesParser } = control("saxes");
      const text =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 32"><g fill="currentColor">' +
        Array.from(
          { length: 42 },
          (_, i) =>
            '<path transform="translate(' + i + ' 0)" d="M0 0L10 10Z"/>',
        ).join("") +
        "</g></svg>";
      return () => {
        const parser = new SaxesParser({ xmlns: true });
        let count = 0;
        parser.on("opentag", () => count++);
        parser.write(text).close();
        return count;
      };
    },
    validate(v) {
      assert.equal(v, 44);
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
      "ed5.cjs",
      "ed2.cjs",
      "ed3.cjs",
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
