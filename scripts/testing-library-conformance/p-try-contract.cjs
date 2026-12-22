"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("p-try"),
  v = require(directory("vp-try"));
const parent = get.resolve("p-limit");
a.equal(
  require("node:module").createRequire(parent).resolve("p-try"),
  get.resolve("p-try"),
);
async function schedule(api) {
  delete require.cache[parent];
  let calls = 0;
  require.cache[get.resolve("p-try")].exports = (...args) => {
    calls++;
    return api(...args);
  };
  const run = get("p-limit")(2);
  let active = 0,
    peak = 0;
  const seen = [];
  const tasks = Array.from({ length: 64 }, (_, id) =>
    run((i) => {
      seen.push(i);
      if (i % 9 === 0) throw new Error("missing");
      active++;
      peak = Math.max(active, peak);
      return Promise.resolve().then(() => {
        active--;
        return i * 2;
      });
    }, id).catch((e) => e.message),
  );
  const output = await Promise.all(tasks);
  a.equal(calls, 64);
  a.equal(peak, 2);
  return { seen, output, remaining: run.pendingCount };
}
async function main() {
  a.deepEqual(await schedule(v), await schedule(ref));
  for (const api of [v, ref]) {
    const log = [];
    const p = api(() => log.push(1));
    log.push(2);
    await p;
    a.deepEqual(log, [1, 2]);
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
