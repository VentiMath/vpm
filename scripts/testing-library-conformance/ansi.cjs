"use strict";
const { bundle } = require("./caller.cjs");
const { JSDOM } = require("jsdom");
const markup =
  '<section aria-label="Registration"><h2>Learners</h2><label>Grade <input type="number" value="8"></label><button disabled>Next</button><span>A &amp; B</span></section>';
function fixture(vpm) {
  const dom = new JSDOM(markup);
  const { prettyDOM, getByRole } = bundle("vansi-styles", vpm);
  const root = dom.window.document.body;
  return {
    print: (options = { highlight: true }, limit = 7000) =>
      prettyDOM(root, limit, options),
    error: () => {
      try {
        getByRole(root, "button", { name: "Back" });
      } catch (error) {
        return error.message;
      }
      throw Error("Expected missing button");
    },
    close: () => dom.window.close(),
  };
}
module.exports = fixture;
