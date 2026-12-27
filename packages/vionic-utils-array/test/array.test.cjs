"use strict";
const assert = require("node:assert/strict"),
  { test } = require("node:test"),
  a = require("vionic-utils-array");
test("entry points and conform preserve scalar and list semantics", async () => {
  const esm = await import("vionic-utils-array");
  assert.equal(esm.default, a);
  for (const name of Object.keys(a)) assert.equal(esm[name], a[name]);
  const values = [null, 0, false, ""];
  assert.equal(a.conform(values), values);
  assert.deepEqual(a.conform(), []);
  for (const item of values) assert.deepEqual(a.conform(item), [item]);
});
test("serial operations await each check before starting the next", async () => {
  const values = Object.freeze(["a", "b", "c"]);
  for (const name of ["map", "filter"]) {
    const trace = [];
    const result = await a[name](values, async (item, i, items) => {
      assert.equal(items, values);
      assert.equal(values[i], item);
      trace.push(item);
      await Promise.resolve();
      trace.push(i);
      return i !== 1;
    });
    assert.deepEqual(trace, ["a", 0, "b", 1, "c", 2]);
    assert.deepEqual(
      result,
      name === "filter" ? ["a", "c"] : [true, false, true],
    );
  }
});
test("parallel checks start together, keep input order and retain the probed value", async () => {
  const pending = [],
    values = ["pod", "adb", "xcodebuild", "bundle"];
  const hits = a.concurrentFilter(values, (...args) => {
    assert.equal(args.length, 1);
    return new Promise((done) => pending.push(done));
  });
  assert.equal(pending.length, 4);
  values.fill("changed");
  for (const i of [3, 0, 2, 1]) pending[i](i !== 1);
  assert.deepEqual(await hits, ["pod", "xcodebuild", "bundle"]);
});
test("holes are skipped without discarding explicit undefined or duplicates", async () => {
  const seen = [];
  const out = await a.concurrentFilter([, "a", , undefined, "a", ,], (v) => {
    seen.push(v);
    return true;
  });
  assert.deepEqual(seen, ["a", undefined, "a"]);
  assert.deepEqual(out, seen);
  assert.deepEqual(
    await a.concurrentFilter([], () => {
      throw Error("unexpected");
    }),
    [],
  );
});
test("rejections propagate, and parallel checks do not stop on a synchronous throw", async () => {
  const fail = new Error("lookup"),
    seen = [];
  await assert.rejects(
    a.concurrentFilter([1, 2, 3], (v) => {
      seen.push(v);
      if (v === 1) throw fail;
      return v === 2 ? Promise.reject(new Error("later")) : true;
    }),
    (e) => e === fail,
  );
  assert.deepEqual(seen, [1, 2, 3]);
  for (const method of ["map", "filter"]) {
    let calls = 0;
    await assert.rejects(
      a[method]([1, 2], async () => {
        calls++;
        throw fail;
      }),
      (e) => e === fail,
    );
    assert.equal(calls, 1);
  }
});
test("reductions handle empty input, initial values and callback indices", async () => {
  const data = Object.freeze([2, 3, 4]),
    seen = [];
  assert.equal(
    await a.reduce(data, async (x, y, i, values) => {
      seen.push(i);
      assert.equal(values, data);
      return x + y;
    }),
    9,
  );
  assert.deepEqual(seen, [1, 2]);
  assert.equal(await a.reduce(data, (a, b) => a + b, ""), "234");
  assert.equal(await a.reduce([], () => 1, 0), 0);
  await assert.rejects(
    a.reduce([], () => 1),
    TypeError,
  );
});
test("edits allocate fresh arrays and preserve out-of-bounds input", () => {
  const input = Object.freeze(["x", "y", "z"]);
  assert.deepEqual(a.move(input, 2, 0), ["z", "x", "y"]);
  assert.deepEqual(a.move(input, 0, 2), ["y", "z", "x"]);
  assert.deepEqual(a.splice(input, -2, 1, "a", "b"), ["x", "a", "b", "z"]);
  assert.deepEqual(a.splice(input, 1), ["x"]);
  assert.deepEqual(a.replace(input, 1, "a"), ["x", "a", "z"]);
  for (const value of [
    a.move(input, -1, 2),
    a.move(input, 1, 3),
    a.replace(input, 3, "p"),
  ]) {
    assert.deepEqual(value, input);
    assert.notEqual(value, input);
  }
});
