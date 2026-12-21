"use strict";
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { samples, observe } = require("./scenes.cjs");
const { load } = require("./library.cjs");
const dom = new JSDOM("<!doctype html><body></body>");
try {
  const doc = dom.window.document;
  const actual = observe(doc, load("vpm"));
  // This deliberately differs from all three controls. The direct reference
  // points to a hidden subtree, including text nested under another hidden node.
  doc.body.innerHTML =
    '<button aria-labelledby="page" aria-describedby="page"></button><span hidden id="page">Page <b hidden>three</b></span>';
  const button = doc.body.firstElementChild;
  for (const key of ["computeAccessibleName", "computeAccessibleDescription"]) {
    assert.equal(load("vpm")[key](button), "Page three");
    for (const name of ["dom-site", "dom-matchers", "dom-accessibility-api"])
      assert.equal(load(name)[key](button), "Page");
  }
  doc.body.replaceChildren();
  for (const name of ["dom-site", "dom-matchers", "dom-accessibility-api"]) {
    const expected = observe(doc, load(name));
    expected.forEach((row, i) => {
      for (const key of Object.keys(row)) {
        assert.equal(
          actual[i][key],
          row[key],
          name + " " + key + " " + samples[i],
        );
      }
    });
    console.log(name, "matched", samples.length, "DOM cases");
  }
} finally {
  dom.window.close();
}
