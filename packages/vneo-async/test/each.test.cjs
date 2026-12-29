"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const api = require("vneo-async");
const { each } = api;

test("both module entries expose the parallel each alias", async () => {
  const mod = await import("vneo-async");
  assert.equal(api.forEach, each);
  assert.equal(mod.default, api);
  assert.equal(mod.each, mod.forEach);
});
test("empty collections and missing input finish inline without visiting", () => {
  for (const input of [undefined, null, [], {}, new Set()]) {
    const log = [];
    assert.equal(
      each(input, assert.fail, (...args) => log.push(args)),
      undefined,
    );
    assert.deepEqual(log, [[null, undefined]]);
  }
});
test("dispatches the full batch before any asynchronous completion and waits for the last", () => {
  const tasks = [];
  let done = 0;
  each(
    ["first", "second", "third"],
    (file, i, next) => tasks.push({ file, i, next }),
    (err) => {
      assert.ifError(err);
      done++;
    },
  );
  assert.deepEqual(
    tasks.map((t) => [t.file, t.i]),
    [
      ["first", 0],
      ["second", 1],
      ["third", 2],
    ],
  );
  tasks[2].next();
  tasks[0].next();
  assert.equal(done, 0);
  assert.throws(() => tasks[0].next(), /already called/);
  tasks[1].next();
  assert.equal(done, 1);
  assert.throws(() => tasks[1].next(), /already called/);
});
test("first error or explicit false settles once without cancelling the rest", () => {
  const failure = Error("read failed");
  for (const signal of [[failure], [null, false]]) {
    const log = [];
    each(
      [1, 2, 3],
      (item, next) => {
        log.push(item);
        if (item === 1) next(...signal);
        else next(Error("late"));
      },
      (err) => log.push(err),
    );
    assert.deepEqual(log, [1, signal[0], 2, 3]);
  }
});
test("synchronous completion, holes, inherited fields and iterable indices", () => {
  function check(items, pairs) {
    const seen = [];
    each(
      items,
      (v, i, next) => {
        seen.push([i, v]);
        next(null, 0);
      },
      (err) => {
        assert.ifError(err);
        seen.push("done");
      },
    );
    assert.deepEqual(seen, [...pairs, "done"]);
  }
  check(
    [, 5],
    [
      [0, undefined],
      [1, 5],
    ],
  );
  check(Object.assign(Object.create({ x: 1 }), { value: 2 }), [["value", 2]]);
  check(new Set(["a", "a", "b"]), [
    [0, "a"],
    [1, "b"],
  ]);
  check("😀x", [
    [0, "😀"],
    [1, "x"],
  ]);
  check(new Map([["a", 1]]), [[0, ["a", 1]]]);
});
test("an iterator is consumed once and stays open across synchronous callbacks", () => {
  const log = [];
  function* stream() {
    yield 1;
    log.push("yield");
    yield 2;
    log.push("end");
  }
  each(
    stream(),
    (x, next) => {
      log.push(x);
      next();
    },
    () => log.push("free"),
  );
  assert.deepEqual(log, [1, "yield", 2, "end", "free"]);
});
test("large synchronous batch and nested calls preserve independent counts", () => {
  let count = 0,
    done = 0;
  each(
    Array(50000),
    (x, next) => {
      count++;
      if (count === 3) each([1], (y, cb) => cb(), next);
      else next();
    },
    (err) => {
      assert.ifError(err);
      done++;
    },
  );
  assert.deepEqual([count, done], [50000, 1]);
});
test("exceptions thrown by either side stay observable", () => {
  const failure = Error("worker");
  assert.throws(
    () =>
      each([1], () => {
        throw failure;
      }),
    (e) => e === failure,
  );
  assert.throws(
    () =>
      each(
        [1],
        (v, next) => next(),
        () => {
          throw failure;
        },
      ),
    (e) => e === failure,
  );
});
