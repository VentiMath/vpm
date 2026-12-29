"use strict";
const { test } = require("node:test"),
  a = require("node:assert/strict");
const {
  Observable,
  Subject,
  of,
  from,
  Subscription,
  UnsubscriptionError,
} = require("vrxjs");
const { map, filter, takeUntil, mergeMap } = require("vrxjs/operators");
test("route compiler IDs to distinct subscriptions", () => {
  const src = new Subject(),
    out = new Subject(),
    seen = [];
  a.equal(src.pipe(), src);
  const sub = src
    .pipe(
      filter(([id]) => id === 2),
      map(([, v], i) => i + v),
    )
    .subscribe(out);
  out.subscribe((v) => seen.push(v));
  src.next([1, "a"]);
  src.next([2, "b"]);
  src.next([2, "c"]);
  sub.unsubscribe();
  src.next([2, "d"]);
  a.deepEqual(seen, ["0b", "1c"]);
  a.equal(src.observed, false);
});
test("reentrancy uses membership at dispatch time and skips canceled subscribers", () => {
  const src = new Subject(),
    log = [];
  let other;
  src.subscribe((v) => {
    log.push("a" + v);
    if (v === 1) {
      other.unsubscribe();
      src.subscribe((t) => log.push("c" + t));
      src.next(2);
    }
  });
  other = src.subscribe((v) => log.push("b" + v));
  src.next(1);
  src.next(3);
  a.deepEqual(log, ["a1", "a2", "c2", "a3", "c3"]);
});
test("synchronous failures stop iterators immediately and finalize once", () => {
  const calls = [];
  function* source() {
    try {
      for (let i = 0; i < 10; i++) {
        calls.push(i);
        yield i;
      }
    } finally {
      calls.push("cleanup");
    }
  }
  const s = from(source())
    .pipe(
      map((x) => {
        if (x === 2) throw new Error("bad header");
        return x;
      }),
    )
    .subscribe({ error: (e) => calls.push(e.message) });
  a.equal(s.closed, true);
  a.deepEqual(calls, [0, 1, 2, "bad header", "cleanup"]);
  s.unsubscribe();
  const done = new Observable((o) => {
    o.complete();
    return () => calls.push("late");
  }).subscribe({});
  done.unsubscribe();
  a.equal(calls.filter((t) => t === "late").length, 1);
});
test("error and complete are terminal for active and late observers", () => {
  for (const fail of [false, true]) {
    const src = new Subject(),
      traces = [];
    const sink = {
      next: (v) => traces.push(v),
      error: (e) => traces.push(e),
      complete: () => traces.push("end"),
    };
    const current = src.asObservable().subscribe(sink);
    src.next(1);
    if (fail) src.error("broken");
    else src.complete();
    src.next(2);
    src.complete();
    const late = src.subscribe(sink);
    a.ok(current.closed && late.closed && !src.observed);
    a.deepEqual(traces, fail ? [1, "broken", "broken"] : [1, "end", "end"]);
  }
});
test("notifier runs first, completion alone does not cancel, teardown detaches both ends", () => {
  const src = new Subject(),
    exit = new Subject();
  let calls = 0;
  new Observable(() => {
    calls++;
  })
    .pipe(takeUntil(of(0)))
    .subscribe();
  a.equal(calls, 0);
  const s = src.pipe(takeUntil(exit)).subscribe(() => calls++);
  exit.complete();
  src.next(2);
  a.equal(calls, 1);
  s.unsubscribe();
  a.ok(!src.observed && !exit.observed);
  const abort = new Subject();
  const active = src.pipe(takeUntil(abort)).subscribe();
  abort.next();
  a.ok(active.closed && !src.observed && !abort.observed);
});
test("process promise completes stdout or forwards errors before any later data", async () => {
  for (const fail of [false, true]) {
    const src = new Subject(),
      seen = [];
    const exit = fail ? Promise.reject("failed") : Promise.resolve();
    const sub = src
      .pipe(takeUntil(exit))
      .subscribe({
        next: (v) => seen.push(v),
        error: (e) => seen.push(e),
        complete: () => seen.push("done"),
      });
    src.next(1);
    await Promise.resolve();
    src.next(2);
    a.deepEqual(seen, [1, fail ? "failed" : "done"]);
    a.ok(sub.closed && !src.observed);
  }
});
test("mergeMap drains pending inner results, including promises, before completion", async () => {
  const a1 = new Subject(),
    b = new Subject(),
    seen = [];
  const s = of(a1, b, Promise.resolve("end"))
    .pipe(mergeMap((x) => x, 1))
    .subscribe({
      next: (x) => seen.push(x),
      complete: () => seen.push("done"),
    });
  b.next("ignored");
  a1.next("a");
  a1.complete();
  b.next("b");
  b.complete();
  a.equal(s.closed, false);
  await Promise.resolve();
  a.deepEqual(seen, ["a", "b", "end", "done"]);
  a.equal(s.closed, true);
});
test("unsubscribing cancels all active inner streams and pending inputs", () => {
  const one = new Subject(),
    two = new Subject(),
    three = new Subject(),
    outer = new Subject();
  const s = outer.pipe(mergeMap((x) => x, 2)).subscribe();
  outer.next(one);
  outer.next(two);
  outer.next(three);
  a.ok(one.observed && two.observed && !three.observed);
  s.unsubscribe();
  a.ok([one, two, three, outer].every((t) => !t.observed));
});
test("empty, fragmented and multiple packet results and projection errors", () => {
  const src = new Subject(),
    out = [];
  const sub = src
    .pipe(
      mergeMap((chunk, i) => {
        if (i === 3) throw Error("decode");
        return chunk;
      }),
    )
    .subscribe({ next: (b) => out.push(b), error: (e) => out.push(e.message) });
  for (const data of [[], [1, 2], [3], [], [4]]) src.next(data);
  a.deepEqual(out, [1, 2, 3, "decode"]);
  a.ok(sub.closed && !src.observed);
});
test("all cleanup handlers run even if earlier ones throw", () => {
  let count = 0;
  const p = new Subscription(() => {
      throw Error("a");
    }),
    c = new Subscription(() => {
      count++;
      throw Error("b");
    });
  p.add(c);
  p.add(() => count++);
  a.throws(
    () => p.unsubscribe(),
    (e) => e instanceof UnsubscriptionError && e.errors.length === 2,
  );
  p.unsubscribe();
  p.add(() => count++);
  a.equal(count, 3);
});
test("wire entry points agree in ESM and CommonJS", async () => {
  a.equal((await import("vrxjs")).Subject, Subject);
  a.equal((await import("vrxjs/operators")).mergeMap, mergeMap);
});
