"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict"),
  create = require("vasamuzakjp-nwsapi");
// Supply just the element and sibling primitives. There is no native selector
// engine on these nodes that the package could accidentally delegate to.
function scene() {
  const document = { nodeType: 9, contentType: "text/html" };
  function add(parent, name, attrs = {}) {
    const prev = parent.lastElementChild ?? null;
    const el = {
      ownerDocument: document,
      nodeType: 1,
      parentElement: parent === document ? null : parent,
      parentNode: parent,
      localName: name,
      namespaceURI: "http://www.w3.org/1999/xhtml",
      id: attrs.id || "",
      previousElementSibling: prev,
      attrs,
      getAttribute(k) {
        return attrs[k] ?? null;
      },
      hasAttribute(k) {
        return Object.hasOwn(attrs, k);
      },
    };
    if (prev) prev.nextElementSibling = el;
    else parent.firstChild = parent.firstElementChild = el;
    parent.lastElementChild = el;
    return el;
  }
  const root = (document.documentElement = add(document, "main"));
  const row = add(root, "section", { class: "panel" });
  const el = add(row, "input", {
    id: "item:1",
    role: "switch  checkbox",
    class: "day\ttoday",
    type: "CHECKBOX",
    "data-lang": "en-US",
  });
  const next = add(row, "button", { class: "day", id: "item2" });
  const last = add(row, "button", { id: "item3" });
  const api = create({ document });
  return { api, document, add, root, row, el, next, last };
}
test("the ESM and CJS entries agree and live mutations are visible", async () => {
  assert.equal((await import("vasamuzakjp-nwsapi")).default, create);
  const { api, el, next, row } = scene();
  const list = api.select(".day", row);
  assert.deepEqual(list, [el, next]);
  el.attrs.class = "history";
  assert.deepEqual(api.select(".day", row), [next]);
  assert.deepEqual(list, [el, next]);
  assert.equal(api.match(".history", el), true);
});
test("combinators, escapes, scope and positional filters", () => {
  const { api, row, el, next, last, root } = scene();
  assert.equal(api.first(":scope > INPUT", row), el);
  assert.equal(api.first("#item\\:1"), el);
  assert.equal(api.closest("main > section.panel", el), row);
  assert.equal(api.closest("button", el), null);
  assert.equal(
    api.match(".panel > [role~=checkbox] + button:first-of-type", next),
    true,
  );
  assert.equal(api.match("input ~ :is(a,button):last-child", last), true);
  assert.equal(api.first("button:nth-child(2 of button)"), last);
  assert.equal(api.first("button:nth-last-child(2)"), next);
  assert.equal(api.first(":root:has(> .panel input)"), root);
  assert.equal(api.first("input:has(+ .day)"), el);
  assert.equal(api.first("section:not(:has(.missing))"), row);
});
test("attribute operators and selector lists keep order with no duplicate elements", () => {
  const { api, row, el, next } = scene();
  for (const sel of [
    '[data-lang|="en"]',
    "[data-lang$=us i]",
    "[type=checkbox]",
    "[role^=sw]",
    "[role*=itch]",
    "[class~=today]",
  ])
    assert.equal(api.match(sel, el), true, sel);
  for (const sel of [
    '[role^=""]',
    '[role~=""]',
    "[role~=check]",
    "[type=checkbox s]",
    "[title]",
  ])
    assert.equal(api.match(sel, el), false, sel);
  assert.deepEqual(api.select("#item2,.day,.today", row), [el, next]);
  const saved = [];
  assert.deepEqual(
    api.select(".day", row, (el) => {
      saved.push(el);
      return false;
    }),
    [el],
  );
  assert.deepEqual(saved, [el]);
});
test("syntax errors are local and disabling logging is independent of exceptions", () => {
  const { api } = scene();
  api.configure({ LOGERRORS: false });
  assert.equal(api.configure("LOGERRORS"), false);
  for (const bad of [
    "",
    "a,",
    ":unknown",
    "a>>b",
    "> p",
    "a >",
    "p[foo=bar z]",
  ])
    assert.throws(() => api.select(bad), { name: "SyntaxError" });
  api.configure({ VERBOSITY: false });
  assert.equal(api.first("p,"), null);
  assert.equal(api.select(".day").length, 2);
});
test("backtracking checks non-nearest ancestors and does not retain elements across runs", () => {
  const { api, add, root } = scene();
  let parent = add(root, "article");
  const outer = add(parent, "div", { class: "a" });
  parent = outer;
  for (let i = 0; i < 36; i++) parent = add(parent, "div", { class: "a" });
  const child = add(parent, "span");
  assert.equal(api.match("article > .a span", child), true);
  const deep = ".target " + ".a ".repeat(18) + "span";
  assert.equal(api.match(deep, child), false);
  outer.attrs.class = "target";
  assert.equal(api.match(deep, child), true);
});
