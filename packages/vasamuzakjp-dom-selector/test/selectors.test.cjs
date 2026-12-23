"use strict";
const assert = require("node:assert/strict"),
  test = require("node:test");
const { DOMSelector } = require("vasamuzakjp-dom-selector");
function documentTree() {
  const document = { nodeType: 9, contentType: "text/html" };
  function child(parent, tag, attrs = {}) {
    const el = {
      nodeType: 1,
      ownerDocument: document,
      localName: tag,
      parentNode: parent,
      parentElement: parent.nodeType === 1 ? parent : null,
      attrs,
      hasAttribute(k) {
        return Object.hasOwn(attrs, k);
      },
      getAttribute(k) {
        return attrs[k] ?? null;
      },
    };
    const previous = parent.lastElementChild;
    if (previous) {
      previous.nextSibling = previous.nextElementSibling = el;
      el.previousElementSibling = previous;
    } else parent.firstElementChild = parent.firstChild = el;
    parent.lastElementChild = el;
    return el;
  }
  const main = (document.documentElement = child(document, "main", {
    dir: "rtl",
    lang: "ar-SA",
  }));
  const field = child(main, "input", { dir: "auto", class: "question" });
  field.value = "(14) שלום";
  const title = child(main, "h2");
  return {
    document,
    main,
    field,
    title,
    child,
    api: new DOMSelector({ document }),
  };
}
test("direction remains live inside logical, relative and positional predicates", () => {
  const { document, main, field, title, api } = documentTree();
  assert.equal(api.closest("main:has(> input:dir(rtl))", field), main);
  assert.equal(api.matches(":where(:dir(ltr),:lang(ar))", title), true);
  const snapshot = api.querySelectorAll(":scope > :is(:dir(rtl))", main);
  assert.deepEqual(snapshot, [field, title]);
  field.value = "x = 2";
  assert.equal(api.matches(":not(:dir(ltr))", field), false);
  assert.equal(
    api.querySelector("main > :nth-child(1 of :dir(rtl))", document),
    title,
  );
  assert.equal(api.closest("main:has(> input:dir(rtl))", field), null);
  assert.deepEqual(snapshot, [field, title]);
  api.clear();
  assert.deepEqual(api.querySelectorAll(":scope > :is(:dir(rtl))", main), [
    title,
  ]);
});
test("automatic text ignores a nested direction boundary and reads Unicode scalars", () => {
  const { title, child, api } = documentTree();
  title.attrs.dir = "auto";
  child(title, "bdi").firstChild = { nodeType: 3, data: "ignore" };
  const span = child(title, "span");
  span.firstChild = { nodeType: 3, data: "😀ש" };
  assert.equal(api.matches(":dir(rtl)", title), true);
  span.firstChild.data = "abc";
  assert.equal(api.matches(":dir(ltr)", title), true);
});
test("style checks identify pseudo-elements without returning them in DOM queries", () => {
  const { field, document, api } = documentTree();
  const check = api.check("input.question::placeholder", field);
  assert.equal(check.ast.type, "SelectorList");
  assert.equal(check.match, true);
  assert.equal(check.pseudoElement, "::placeholder");
  assert.equal(api.matches("input::placeholder", field), false);
  assert.deepEqual(api.querySelectorAll("input::placeholder", document), []);
  assert.equal(api.check("button::after", field).match, false);
  assert.equal(api.check("button::after", field).pseudoElement, "::after");
  assert.equal(api.matches(":is(:unknown, input)", field), true);
  assert.equal(api.matches(":active", field), false);
});
test("invalid input uses the caller exception type or the requested fallback", () => {
  const { document, field } = documentTree();
  class Failure extends Error {
    constructor(text, name) {
      super(text);
      this.name = name;
    }
  }
  const api = new DOMSelector({ document, DOMException: Failure });
  assert.throws(() => api.matches("p[", field), Failure);
  assert.throws(() => api.matches(":bad", field), { name: "SyntaxError" });
  assert.throws(() => api.matches("*", document), TypeError);
  assert.equal(api.matches("p[", field, { noexcept: true }), false);
  assert.equal(api.closest("p[", field, { noexcept: true }), null);
  assert.deepEqual(
    api.querySelectorAll("p[", document, { noexcept: true }),
    [],
  );
});
test("jsdom wrapper identity survives attribute changes and plan eviction", () => {
  const { document, field } = documentTree();
  const api = new DOMSelector({ document }, document, {
    idlUtils: { wrapperForImpl: (n) => n.wrapper },
  });
  const root = { wrapper: document };
  assert.equal(api.querySelector(".question", root), field);
  field.attrs.class = "explanation";
  assert.equal(api.querySelector(".question", root), null);
  for (let i = 0; i < 1100; i++)
    assert.equal(api.matches(".a" + i, { wrapper: field }), false);
  assert.equal(api.querySelector(".explanation", root), field);
});
