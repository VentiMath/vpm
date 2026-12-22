"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "pretty-format",
  vpm = "vpretty-format";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");

const markup =
  '<form aria-label="Signup"><h2>Learners</h2><label>Grade <input type="number" value="8"></label><button disabled>Next</button><span>A &amp; B</span></form>';
function scene(line) {
  const api = control("./caller.cjs").bundle(vpm, line === vpm);
  const { JSDOM } = control("jsdom");
  const dom = new JSDOM(markup);
  return { api, element: dom.window.document.body.firstChild };
}
const cases = [false, true].map((highlight) => ({
  name: highlight
    ? "Highlighted form diagnostic"
    : "VentiMath plain DOM inspection",
  make(line) {
    const { api, element } = scene(line);
    const options = { highlight };
    return () => api.prettyDOM(element, undefined, options);
  },
  validate(text) {
    assert.equal(text.includes("\x1b["), highlight);
    assert.match(text, /Learners/);
    assert.match(text, /Next/);
  },
}));
cases.push({
  name: "Missing control by role and name",
  make(line) {
    const { api, element } = scene(line);
    const options = { name: "Back" };
    return () => {
      try {
        api.getByRole(element, "button", options);
      } catch (e) {
        return e.message;
      }
    };
  },
  validate(text) {
    assert.match(text, /Back/);
    assert.match(text, /Next/);
    assert.match(text, /Signup/);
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
      "values.cjs",
      "dom.cjs",
      "../vansi-styles/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
