"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const Pend = require("vpend");

test("the default export runs work immediately, holds occupy slots and wait is synchronous at rest", async () => {
  assert.equal((await import("vpend")).default, Pend);
  const q = new Pend(),
    events = [];
  assert.equal(q.max, Infinity);
  q.wait((err) => events.push(err));
  q.max = 1;
  const release = q.hold(),
    second = q.hold();
  q.go((done) => {
    events.push("read");
    done();
  });
  q.wait((err) => events.push(err));
  assert.equal(q.pending, 2);
  release();
  assert.deepEqual(events, [null]);
  second();
  assert.deepEqual(events, [null, "read", undefined]);
  assert.equal(q.pending, 0);
  assert.throws(second, /callback called twice/);
  assert.equal(q.pending, 0);
});
test("FIFO with a changing cap and first error retained for future waits", () => {
  const q = new Pend(),
    started = [],
    completions = [],
    seen = [];
  q.max = 1;
  for (let i = 0; i < 4; i++)
    q.go((cb) => {
      started.push(i);
      completions.push(cb);
    });
  q.wait((err) => seen.push(err));
  q.max = 3;
  assert.deepEqual(started, [0, 1, 2]);
  q.max = 1;
  const error = new Error("first");
  completions[2](error);
  completions[1](new Error("later"));
  assert.deepEqual(started, [0, 1, 2]);
  completions[0]();
  assert.deepEqual(started, [0, 1, 2, 3]);
  completions[3]();
  q.wait((err) => seen.push(err));
  assert.deepEqual(seen, [error, error]);
});
test("a fresh batch from a waiter has its own listeners", () => {
  const q = new Pend(),
    events = [];
  let resume;
  const done = q.hold();
  q.wait(() => {
    events.push("start");
    resume = q.hold();
    q.wait(() => events.push("second"));
  });
  q.wait(() => events.push("other"));
  done();
  assert.deepEqual(events, ["start", "other"]);
  resume();
  assert.deepEqual(events, ["start", "other", "second"]);
});
test("long synchronous backlog is delivered once per task without recursive dispatch", () => {
  const q = new Pend();
  q.max = 1;
  const first = q.hold();
  let next = 0,
    finished = 0;
  for (let i = 0; i < 50000; i++)
    q.go((done) => {
      assert.equal(i, next++);
      done();
    });
  q.wait(() => finished++);
  first();
  assert.equal(next, 50000);
  assert.equal(q.pending, 0);
  assert.equal(finished, 1);
});
test("thrown tasks release their slot, preserve failures and leave later reads runnable", () => {
  const q = new Pend();
  q.max = 1;
  const failure = new Error("read failed");
  assert.throws(
    () =>
      q.go(() => {
        throw failure;
      }),
    (e) => e === failure,
  );
  assert.equal(q.pending, 0);
  const done = q.hold();
  let seen = 0;
  q.go(() => {
    throw failure;
  });
  q.go((next) => {
    seen++;
    next();
  });
  q.wait((err) => {
    assert.equal(err, failure);
    seen++;
  });
  assert.throws(done, (e) => e === failure);
  assert.equal(seen, 2);
  assert.equal(q.pending, 0);
});
test("completion followed by a throw cannot release another in-flight task", () => {
  const q = new Pend();
  const hold = q.hold();
  assert.throws(
    () =>
      q.go((done) => {
        done();
        throw new Error("late");
      }),
    /late/,
  );
  assert.equal(q.pending, 1);
  hold();
  assert.equal(q.pending, 0);
});
test("a throwing waiter does not strand later waiters", () => {
  const q = new Pend(),
    hold = q.hold();
  let called = false;
  q.wait(() => {
    throw new Error("listener");
  });
  q.wait(() => {
    called = true;
  });
  assert.throws(hold, /listener/);
  assert.equal(called, true);
});
test("invalid limits and tasks fail before enqueue", () => {
  const q = new Pend();
  for (const limit of [0, -1, NaN, 1.2])
    assert.throws(() => {
      q.max = limit;
    }, RangeError);
  assert.throws(() => q.go(null), TypeError);
  assert.throws(() => q.wait(3), TypeError);
  assert.equal(q.pending, 0);
});
test("a failure during cleanup does not hide the original task error", () => {
  const q = new Pend();
  const taskError = new Error("read"),
    listenerError = new Error("listener");
  assert.throws(
    () =>
      q.go(() => {
        q.wait(() => {
          throw listenerError;
        });
        throw taskError;
      }),
    (e) =>
      e instanceof AggregateError &&
      e.errors[0] === taskError &&
      e.errors[1] === listenerError,
  );
  assert.equal(q.error, taskError);
  assert.equal(q.pending, 0);
});
