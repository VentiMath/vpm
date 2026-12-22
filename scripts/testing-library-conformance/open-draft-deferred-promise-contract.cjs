"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/adapters/package.json",
  ),
  ref = get("@open-draft/deferred-promise"),
  v = require(directory("vopen-draft-deferred-promise"));
async function exercise(api, abort) {
  const p = new api.DeferredPromise(),
    signal = new api.DeferredPromise();
  const raced = Promise.race([p, signal]);
  const log = [p.state, signal.state];
  if (abort) signal.reject("cancelled");
  else p.resolve({ status: 201 });
  log.push(signal.rejectionReason);
  log.push(await raced.catch((e) => e), p.state, signal.state);
  return log;
}
async function run() {
  for (const abort of [true, false])
    a.deepEqual(await exercise(v, abort), await exercise(ref, abort));
  const d = new ref.DeferredPromise();
  d.resolve(1);
  d.reject("late");
  a.equal(await d, 1);
  a.equal(d.rejectionReason, "late");
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
