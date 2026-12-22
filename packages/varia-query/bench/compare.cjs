"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "aria-query",
  vpm = "varia-query";
const { createRequire } = require("node:module");
const control = createRequire(root + "/" + fixture + "package.json");
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");

const byName = [
  ["button", "pressed"],
  ["link", "current"],
  ["checkbox", "checked"],
  ["tab", "selected"],
  ["slider", "valuenow"],
  ["combobox", "expanded"],
  ["status", "busy"],
  ["heading", "checked"],
].map(([name, state]) => [name, "aria-" + state]);
const cases = [
  {
    name: "Eight role and state filters",
    make(line) {
      const { roles } = load(line);
      return () => {
        let matched = 0;
        for (const [name, filter] of byName)
          if (roles.get(name).props[filter] !== undefined) matched++;
        return matched;
      };
    },
    validate(n) {
      assert.equal(n, 7);
    },
  },
  {
    name: "Implicit tag selectors for four roles",
    make(line) {
      const { roleElements } = load(line);
      const names = ["button", "heading", "link", "textbox"];
      return () => {
        let size = 0;
        for (const name of names) {
          const selectors = new Set();
          for (const concept of roleElements.get(name))
            selectors.add(concept.name);
          size += selectors.size;
        }
        return size;
      };
    },
    validate(n) {
      assert.equal(n, 12);
    },
  },
  {
    name: "Scratchpad Undo by role and name",
    make(line) {
      const { JSDOM } = control("jsdom"),
        { bundle } = control("./caller.cjs");
      const { getByRole } = bundle(vpm, line === vpm);
      const doc = new JSDOM(
        '<section><button>Pen</button><button>Erase</button><button aria-label="Undo"></button><button>Clear</button><button>Done</button></section>',
      ).window.document;
      const options = { name: "Undo" };
      return () => getByRole(doc.body, "button", options);
    },
    validate(node) {
      assert.equal(node.getAttribute("aria-label"), "Undo");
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
      "roles.cjs",
      "html.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "caller.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
