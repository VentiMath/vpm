"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict"),
  path = require("node:path");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/testing-library-conformance/";
const reference = require("node:module").createRequire(
  path.join(root, fixture, "package.json"),
);
const options = {
  url: "https://example.test/problems/",
  pretendToBeVisual: true,
};
const shell = "<!doctype html><html><body></body></html>";
const question =
  '<section><label>Answer <input type="text"></label><button>Check</button><p class="result">Try again</p></section>';
function make(line, markup = shell) {
  const { JSDOM } =
    line === "jsdom" ? reference(line) : require("../index.cjs");
  return new JSDOM(markup, options).window;
}
const windows = [];
function open(line, markup) {
  const w = make(line, markup);
  windows.push(w);
  return w;
}
const cases = [
  {
    name: "Escaped dialog title lookup",
    make(line) {
      const w = open(line, '<dialog><h2 id=":r7:">Edit</h2></dialog>');
      const escape = line === "jsdom" ? reference("css.escape") : w.CSS.escape;
      const parent = w.document.querySelector("dialog");
      return () => parent.querySelector("#" + escape(":r7:")).textContent;
    },
    validate(value) {
      assert.equal(value, "Edit");
    },
  },
  {
    name: "Read scroll axes",
    make(line) {
      const w = open(
        line,
        '<section style="writing-mode:vertical-rl;direction:rtl"></section>',
      );
      const panel = w.document.querySelector("section");
      return () => {
        const style = w.getComputedStyle(panel);
        return [style.writingMode, style.direction];
      };
    },
    validate(value) {
      assert.deepEqual(value, ["vertical-rl", "rtl"]);
    },
  },
  {
    name: "Create and close a test window",
    async: true,
    make(line) {
      return async () => {
        const w = make(line);
        const value = w.document.body.tagName;
        w.close();
        await Promise.resolve();
        return value;
      };
    },
    validate(value) {
      assert.equal(value, "BODY");
    },
  },
  {
    name: "Replace and query 12 questions",
    make(line) {
      const body = open(line).document.body,
        markup = question.repeat(12);
      return () => {
        body.innerHTML = markup;
        return body.querySelectorAll("section > label input[type=text]").length;
      };
    },
    validate(value) {
      assert.equal(value, 12);
    },
  },
  {
    name: "Delegated click and DOM update",
    make(line) {
      const w = open(line, question),
        d = w.document,
        b = d.querySelector("button"),
        out = d.querySelector(".result");
      let count = 0;
      d.body.addEventListener("click", (e) => {
        if (e.target === b) out.textContent = String(++count);
      });
      return () => {
        const before = count;
        b.click();
        return Number(out.textContent) - before;
      };
    },
    validate(value) {
      assert.equal(value, 1);
    },
  },
  {
    name: "Compute visibility",
    make(line) {
      const w = open(line, "<style>.result {display:none}</style>" + question),
        out = w.document.querySelector(".result");
      return () => w.getComputedStyle(out).display;
    },
    validate(value) {
      assert.equal(value, "none");
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "jsdom",
    vpm: "vjsdom",
    cases,
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "events.cjs",
      "window.cjs",
      "dom.cjs",
      "styles.cjs",
      "elements.cjs",
      "bench/compare.cjs",
      fixture + "package-lock.json",
      "../vparse5/build.cjs",
      "../vparse5/tree.cjs",
      "../vparse5/read.cjs",
      "../vasamuzakjp-dom-selector/index.cjs",
      "../vasamuzakjp-nwsapi/index.cjs",
      "../vcssstyle/index.cjs",
      "../vcssstyle/values.cjs",
      "../vcss-escape/escape.cjs",
      "../vacemir-cssom/index.cjs",
    ],
    cleanup() {
      for (const w of windows) w.close();
    },
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
