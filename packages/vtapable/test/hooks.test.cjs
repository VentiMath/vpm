"use strict";
const test = require("node:test"),
  a = require("node:assert/strict"),
  api = require("vtapable");
const { SyncHook, AsyncSeriesHook, AsyncSeriesBailHook } = api;
test("named exports and defaults are shared", async () => {
  const esm = await import("vtapable");
  a.equal(esm.default, api);
  a.equal(esm.AsyncSeriesHook, AsyncSeriesHook);
});
test("stage views share usage and obey before, ties, and local overrides", () => {
  const h = new SyncHook(["message"], "resolveStep"),
    out = [];
  const early = h.withOptions({ stage: -1 });
  a.equal(early.name, "resolveStep");
  a.equal(early.isUsed(), false);
  h.tap("middle", () => out.push("middle"));
  early.tap("a", () => out.push("a"));
  early.withOptions({ stage: 3 }).tap("last", () => out.push("last"));
  early.tap({ name: "b", stage: 0 }, () => out.push("b"));
  h.tap({ name: "first", before: ["b", "a"], stage: 8 }, () =>
    out.push("first"),
  );
  a.equal(early.isUsed(), true);
  h.call("request");
  a.deepEqual(out, ["first", "a", "middle", "b", "last"]);
  a.throws(() => h.tap("", () => {}));
  a.throws(() => early.tapAsync("x", () => {}));
  a.throws(() => h.tapPromise("x", async () => {}));
});
test("argument labels are inert, and registration during dispatch waits for the next call", () => {
  const out = [],
    h = new SyncHook(["not a valid variable"]);
  h.tap("add", function (...args) {
    out.push(args);
    h.tap({ name: "new", stage: -1 }, () => out.push("new"));
  });
  h.call(1, 2);
  h.call(3);
  a.deepEqual(out, [[1], "new", [3]]);
});
test("promise and callback taps run in order and ignore non-bailing results", async () => {
  const out = [],
    h = new AsyncSeriesHook(["r"]);
  h.tap("a", (p) => out.push(p));
  h.tapAsync("b", (p, done) =>
    queueMicrotask(() => {
      out.push(p + 1);
      done(null, true);
    }),
  );
  h.tapPromise("c", async (p) => out.push(p + 2));
  a.equal(await h.promise(1), undefined);
  a.deepEqual(out, [1, 2, 3]);
});
test("only undefined continues, including on callback and promise paths", async () => {
  for (const v of [null, false, 0, "", 42])
    for (const method of ["tap", "tapAsync", "tapPromise"]) {
      const h = new AsyncSeriesBailHook(["x"]);
      h.tap("skip", () => undefined);
      h[method](
        "value",
        method === "tapAsync"
          ? (x, cb) => cb(null, x)
          : method === "tapPromise"
            ? async (x) => x
            : (x) => x,
      );
      h.tap("unexpected", () => a.fail());
      a.equal(await h.promise(v), v);
    }
});
test("callback delivery stays synchronous on sync file probes and handles duplicate completion", () => {
  const h = new AsyncSeriesBailHook([]),
    out = [];
  h.tapAsync("a", (cb) => {
    cb();
    cb(null, "twice");
  });
  h.tapAsync("b", (cb) => cb(null, "first"));
  h.callAsync((err, x) => {
    a.ifError(err);
    out.push(x);
  });
  a.deepEqual(out, ["first"]);
  a.throws(
    () =>
      h.callAsync(() => {
        throw Error("caller");
      }),
    /caller/,
  );
});
test("errors stop dispatch on all three paths", async () => {
  const err = Error("read");
  for (const setup of [
    (h) =>
      h.tap("a", () => {
        throw err;
      }),
    (h) => h.tapAsync("a", (cb) => cb(err)),
    (h) =>
      h.tapPromise("a", async () => {
        throw err;
      }),
  ]) {
    const h = new AsyncSeriesHook();
    setup(h);
    h.tap("unexpected", () => a.fail());
    await a.rejects(h.promise(), (e) => e === err);
  }
  const h = new SyncHook();
  h.tap("a", () => {
    throw err;
  });
  a.throws(
    () => h.call(),
    (e) => e === err,
  );
  await a.rejects(h.promise(), (e) => e === err);
});
test("concurrent dispatches keep their own cursor and listener set", async () => {
  const h = new AsyncSeriesBailHook(["request"]),
    pending = [];
  h.tapAsync("pending", (r, cb) => pending.push(cb));
  const first = h.promise("a");
  h.tap("hit", (r) => r);
  const second = h.promise("b");
  pending[1]();
  pending[0]();
  a.deepEqual(await Promise.all([first, second]), [undefined, "b"]);
});
test("callback pair keeps its snapshot across delayed, repeated and throwing completions", async () => {
  const h = new AsyncSeriesBailHook(["file", "options"]);
  let resume;
  h.tapAsync("open", (f, o, cb) => {
    resume = cb;
  });
  const calls = [];
  h.callAsync("x", {}, (...result) => calls.push(result));
  h.tapAsync("later", (f, o, cb) => cb(null, "new"));
  resume();
  resume(null, true);
  a.deepEqual(calls, [[null]]);
  const p = h.promise("y", {});
  resume();
  a.equal(await p, "new");
  const failure = new AsyncSeriesHook(["x", "y"]);
  failure.tapAsync("error", (x, y, cb) => {
    resume = cb;
    throw Error("stopped");
  });
  failure.callAsync("x", "y", (error) => calls.push(error.message));
  resume();
  a.deepEqual(calls, [[null], "stopped"]);
});
