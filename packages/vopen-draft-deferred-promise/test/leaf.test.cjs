const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vopen-draft-deferred-promise");
test("late abort cannot overwrite a response", async () => {
  const x = new v.DeferredPromise();
  const { resolve, reject } = x;
  resolve(42);
  reject("late");
  a.equal(await x, 42);
  a.equal(x.state, "fulfilled");
  a.equal(x.rejectionReason, undefined);
});
test("first reason survives duplicate completions", async () => {
  const p = new v.DeferredPromise();
  p.reject("first");
  p.reject("second");
  a.equal(await p.catch((x) => x), "first");
  a.equal(p.state, "rejected");
  a.equal(p.rejectionReason, "first");
});
test("adopts promises once", async () => {
  const p = new v.DeferredPromise();
  let calls = 0;
  p.resolve({
    get then() {
      calls++;
      return (yes, no) => no(3);
    },
  });
  a.equal(await p.catch((x) => x), 3);
  a.equal(calls, 1);
  a.equal(p.rejectionReason, 3);
  a.equal(p.state, "rejected");
  const q = new v.DeferredPromise();
  q.resolve(q);
  await a.rejects(q, TypeError);
});
