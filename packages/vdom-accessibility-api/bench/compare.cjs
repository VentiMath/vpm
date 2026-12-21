"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/dom-accessibility-api-conformance";
const requireFixture = require("node:module").createRequire(
  path.resolve(root, fixture, "package.json"),
);
const { load } = requireFixture("./library.cjs");

function batch(name, rows) {
  return {
    name,
    make(line) {
      const { JSDOM } = requireFixture("jsdom");
      const { computeAccessibleName } = load(line);
      const dom = new JSDOM(
        "<!doctype html><body>" +
          rows.map(([html]) => html).join("") +
          "</body>",
      );
      const controls = Array.from(
        dom.window.document.querySelectorAll("[data-target]"),
      );
      assert.equal(controls.length, rows.length);
      const options = { computedStyleSupportsPseudoElements: false };
      return () => controls.map((el) => computeAccessibleName(el, options));
    },
    validate(output) {
      assert.deepEqual(
        output,
        rows.map((row) => row[1]),
      );
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "dom-site",
    vpm: "vpm",
    cases: [
      batch(
        "Reader navigation (8 names)",
        Array.from({ length: 8 }, (_, i) => [
          '<a data-target href="#unit' +
            i +
            '"><span>Unit ' +
            i +
            "</span><span><div><span>Read</span></div></span></a>",
          "Unit " + i + "Read",
        ]),
      ),
      batch("Contest form (6 names)", [
        ["<h2 data-target>Registration</h2>", "Registration"],
        [
          '<label for="email">Email</label><input id="email" type="email" data-target>',
          "Email",
        ],
        [
          '<label><input data-target type="checkbox">Join this round</label>',
          "Join this round",
        ],
        ['<button data-target type="button">Cancel</button>', "Cancel"],
        [
          '<button data-target aria-labelledby="save next"><b>Submit</b></button><span id="save">Save</span><span id="next">changes</span>',
          "Save changes",
        ],
        [
          '<button data-target aria-label="Clear answer"><svg aria-hidden="true"></svg></button>',
          "Clear answer",
        ],
      ]),
      batch(
        "Scratchpad toolbar (5 names)",
        ["Pen", "Erase", "Undo", "Clear", "Done"].map((label) => [
          '<button data-target aria-label="' +
            label +
            '"><svg aria-hidden="true"><title>Icon</title></svg></button>',
          label,
        ]),
      ),
    ],
    files: [
      "index.cjs",
      "roles.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "/library.cjs",
      fixture + "/package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
