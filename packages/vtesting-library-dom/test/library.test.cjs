"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const dom = require("vtesting-library-dom");
test("query families, custom roots and entry points", async () => {
  const esm = await import("vtesting-library-dom");
  assert.equal(Object.keys(dom.queries).length, 48);
  for (const [key, fn] of Object.entries(dom.queries)) {
    assert.equal(fn, esm[key]);
    assert.equal(typeof dom.screen[key], "function");
  }
  const root = { id: 3 };
  assert.equal(dom.within(root, { value: (el, n) => el.id + n }).value(7), 10);
  assert.throws(() => dom.screen.getByText("test"), /document/);
  assert.equal(dom.getDefaultNormalizer()("  hello  \n world "), "hello world");
});
test("async retries do not overlap and settle once", async () => {
  let active = 0,
    calls = 0,
    overlap = false;
  const value = await dom.waitFor(
    async () => {
      if (++active > 1) overlap = true;
      calls++;
      await new Promise((resolve) => setTimeout(resolve, 4));
      active--;
      if (calls === 1) throw Error("pending");
      return 17;
    },
    { interval: 1, timeout: 1000 },
  );
  assert.equal(value, 17);
  assert.equal(calls, 2);
  assert.equal(overlap, false);
});
test("rejection and cleanup on timeout", async () => {
  let calls = 0;
  await assert.rejects(
    dom.waitFor(
      () => {
        calls++;
        throw Error("waiting");
      },
      {
        timeout: 20,
        interval: 2,
        onTimeout: (err) => new Error("last " + err.message),
      },
    ),
    /last waiting/,
  );
  const saved = calls;
  await new Promise((resolve) => setTimeout(resolve, 12));
  assert.equal(calls, saved);
  await assert.rejects(
    dom.waitForElementToBeRemoved(() => null),
    /already/,
  );
});
test("event dispatch uses configured wrappers", () => {
  const previous = dom.getConfig();
  let count = 0;
  try {
    dom.configure({
      eventWrapper(fn) {
        count++;
        return fn();
      },
    });
    const event = {};
    assert.equal(
      dom.fireEvent(
        {
          dispatchEvent(e) {
            assert.equal(e, event);
            return false;
          },
        },
        event,
      ),
      false,
    );
    assert.equal(count, 1);
  } finally {
    dom.configure(previous);
  }
});
