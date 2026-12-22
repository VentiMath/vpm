"use strict";
const { expect, test } = require("bun:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { directory } = require("../caller.cjs");
require(directory("vtesting-library-jest-dom") + "/index.cjs");

function failure(fn, ...details) {
  let report;
  try {
    fn();
  } catch (err) {
    report = err.message;
  }
  assert.ok(report, "assertion should have failed");
  assert.doesNotMatch(report, /ExpectMatcherUtils|TypeError/);
  for (const detail of details) assert.ok(report.includes(detail), report);
}

test("Bun reports both sides of failures for the contest links", () => {
  const { window } = new JSDOM("<a>Winner</a>");
  try {
    const link = window.document.querySelector("a");
    for (const href of [
      "/apps/contests/usamo/winners/1997",
      "https://example.com/imo",
      "/apps/contests/people/314000020",
    ]) {
      link.setAttribute("href", href);
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveAttribute(
        "href",
        expect.stringContaining(href.slice(-3)),
      );
      expect(link).not.toHaveAttribute("title");
      failure(
        () => expect(link).toHaveAttribute("href", "/wrong"),
        "toHaveAttribute",
        "Expected",
        "/wrong",
        "Received",
        href,
      );
      failure(
        () => expect(link).not.toHaveAttribute("href", href),
        "not.toHaveAttribute",
        href,
      );
      failure(
        () => expect(link).toHaveAttribute("title", "Related person"),
        "Related person",
        "missing attribute",
        "title",
      );
    }
    link.setAttribute("title", "");
    expect(link).toHaveAttribute("title");
    expect(link).toHaveAttribute("title", "");
    failure(() => expect(link).not.toHaveAttribute("title"), 'title=""');
    failure(
      () => expect(link).toHaveAttribute("title", "Winner"),
      'title=""',
      "Winner",
    );
    failure(() => expect(null).not.toHaveAttribute("href"), "DOM element");
  } finally {
    window.close();
  }
});
test("Bun can extend from the preload and format other failures", () => {
  const { window } = new JSDOM("<form><input name='year' value='1997'></form>");
  try {
    const form = window.document.querySelector("form");
    expect(form).toBeInTheDocument();
    expect(null).not.toBeInTheDocument();
    expect(form).toHaveFormValues({ year: "1997" });
    failure(
      () => expect(form).toHaveFormValues({ year: "1998" }),
      "1997",
      "1998",
    );
    failure(
      () => expect(form).toHaveTextContent("Contest"),
      "Contest",
      "Received",
    );
  } finally {
    window.close();
  }
});
