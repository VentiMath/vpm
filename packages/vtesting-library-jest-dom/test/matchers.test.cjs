"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const all = require("vtesting-library-jest-dom/matchers");
test("explicit exports agree and importing the matcher set needs no runner", async () => {
  const esm = await import("vtesting-library-jest-dom/matchers");
  for (const name of Object.keys(all)) assert.equal(esm[name], all[name]);
  assert.equal(Object.keys(all).length, 8);
});
test("both entry points honor the explicitly installed global runner exactly once", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "expect");
  const calls = [];
  Object.defineProperty(globalThis, "expect", {
    configurable: true,
    value: {
      extend(set) {
        calls.push(set);
      },
    },
  });
  try {
    require("vtesting-library-jest-dom");
    await import("vtesting-library-jest-dom");
    assert.deepEqual(calls, [all]);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "expect", descriptor);
    else delete globalThis.expect;
  }
});
test("a bad subject gives a matcher error even under negation", () => {
  for (const [key, fn] of Object.entries(all)) {
    for (const subject of [undefined, {}, "button", 2, { nodeType: 1 }]) {
      assert.throws(() => fn.call({ isNot: true }, subject), new RegExp(key));
    }
  }
  assert.equal(all.toBeInTheDocument.call({ isNot: true }, null).pass, false);
  assert.throws(() => all.toBeInTheDocument.call({}, null), /DOM element/);
});
test("diagnostics keep the receiver and use a single captured value", () => {
  let reads = 0,
    formats = 0;
  class Element {
    getAttribute() {
      reads++;
      return "1997";
    }
  }
  Element.prototype.ownerDocument = { defaultView: { Element } };
  const ctx = {
    equals(left, right) {
      assert.equal(this, ctx);
      return left === right;
    },
    utils: {
      stringify(x) {
        assert.equal(this, ctx.utils);
        formats++;
        return JSON.stringify(x);
      },
    },
  };
  const r = all.toHaveAttribute.call(ctx, new Element(), "href", "1998");
  assert.equal(formats, 0);
  assert.equal(r.pass, false);
  assert.match(r.message(), /Expected\n  href="1998"\nReceived\n  href="1997"/);
  assert.equal(reads, 1);
  assert.equal(formats, 2);
});
