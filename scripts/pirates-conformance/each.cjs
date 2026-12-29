"use strict";
const { candidate } = require("../native-run-conformance/fixture.cjs");
const { batch, local } = require("./batch.cjs");
const assert = require("node:assert/strict");
const vpm = candidate("vneo-async"),
  control = local("neo-async");

function trace(api, seed) {
  const size = seed % 27;
  const items = Array.from({ length: size }, (_, i) => "file" + i);
  const collection = [
    items,
    new Set(items),
    Object.fromEntries(items.map((file, i) => ["id" + i, file])),
  ][seed % 3];
  const events = [],
    calls = [];
  let completed = 0;
  function onFile(value, key, next) {
    const i = Number(value.slice(4));
    events.push(["visit", value, key]);
    const done = () => {
      events.push(["callback", i]);
      if (i === seed % 8 && seed & 1) next("failure-" + i);
      else if (i === seed % 11 && seed & 2) next(null, false);
      else next(null, true);
    };
    if ((seed + i) % 4 === 0) done();
    else calls.push(done);
  }
  const visit = seed & 4 ? onFile : (value, next) => onFile(value, null, next);
  api.each(collection, visit, (...args) => {
    completed++;
    events.push(["free", ...args]);
  });
  let n = seed + 1;
  while (calls.length) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    calls.splice(n % calls.length, 1)[0]();
  }
  assert.equal(completed, 1);
  return events;
}

(async () => {
  for (let seed = 0; seed < 1024; seed++)
    assert.deepEqual(
      trace(vpm, seed),
      trace(control, seed),
      "schedule " + seed,
    );
  console.log(
    "1024 callback schedules matched neo-async with synchronous and deferred work, failures and early completion",
  );
  const original = local("graceful-fs");
  const expected = await batch(original, control);
  assert.deepEqual(await batch(original, vpm), expected);
  assert.deepEqual(await batch(candidate("vgraceful-fs"), vpm), expected);
  console.log(
    "24-file jscodeshift batch matched with vneo-async alone and with vgraceful-fs",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
