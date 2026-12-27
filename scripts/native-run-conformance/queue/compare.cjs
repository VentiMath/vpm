"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { compileFunction } = require("node:vm");
const { candidate, rebind } = require("../fixture.cjs");
const { checkArchives } = require("../archive.cjs");
const installed = require("pend"),
  vpm = candidate("vpend");

// Run the unmodified tests distributed with pend. Bind only the package
// import and the final console message used to confirm test completion.
async function upstreamTests() {
  const filename = require.resolve("pend/test.js");
  const run = compileFunction(
    fs.readFileSync(filename, "utf8"),
    ["require", "console"],
    { filename },
  );
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("pend tests did not complete")),
      15000,
    );
    run((id) => (id === "./" ? vpm : require(id)), {
      log(message) {
        clearTimeout(timeout);
        assert.equal(message, "5 tests passed.");
        resolve();
      },
    });
  });
}
function trace(Pend, max, seed) {
  const q = new Pend(),
    active = [],
    events = [];
  q.max = max;
  const record = (event, id) =>
    events.push([event, id, q.pending, q.error?.message ?? q.error]);
  const wait = () => q.wait((err) => record("idle", err?.message ?? err));
  const release = q.hold();
  const finish = () => {
    const [job] = active.splice(seed % active.length, 1);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const failure = seed % 11 === 0 ? new Error("read " + job.id) : undefined;
    record("finish", job.id);
    job.cb(failure);
  };
  for (let id = 0; id < 50; id++) {
    q.go((cb) => {
      record("start", id);
      active.push({ cb, id });
    });
    if (id === 9) release();
    if (id % 7 === 0) wait();
    if (active.length && id % 3 === 0) finish();
  }
  while (active.length) finish();
  wait();
  assert.equal(q.pending, 0);
  assert.equal(events.filter((e) => e[0] === "start").length, 50);
  return events;
}

async function reads(Pend, fd) {
  const started = [],
    completed = [];
  let busy = 0,
    peak = 0;
  const driver = rebind(require.resolve("fd-slicer"), {
    pend: Pend,
    fs: {
      ...fs,
      read(file, data, offset, size, at, done) {
        started.push(at);
        peak = Math.max(peak, ++busy);
        if (at === 17) {
          setImmediate(() => {
            busy--;
            done(new Error("synthetic read failure"), 0, data);
          });
        } else {
          fs.read(file, data, offset, size, at, (...args) => {
            busy--;
            done(...args);
          });
        }
      },
    },
  });
  const file = driver.createFromFd(fd);
  assert.ok(file.pend instanceof Pend);
  const positions = Array.from({ length: 128 }, (_, i) => (i * 43) % 128);
  const tasks = positions.map(
    (at) =>
      new Promise((resolve, reject) => {
        file.read(Buffer.alloc(1), 0, 1, at, (err, n, bytes) => {
          completed.push(at);
          if (at === 17 && err?.message === "synthetic read failure")
            resolve("failed");
          else if (err) reject(err);
          else resolve(n === 1 ? bytes[0] : -1);
        });
      }),
  );
  const result = await Promise.all(tasks);
  assert.deepEqual(started, positions);
  assert.deepEqual(completed, positions);
  assert.equal(peak, 1);
  assert.equal(file.pend.pending, 0);
  assert.deepEqual(
    result,
    positions.map((at) => (at === 17 ? "failed" : at)),
  );
  return result;
}
async function check() {
  const tests = upstreamTests();
  let cases = 0;
  for (const max of [1, 2, 5, Infinity])
    for (let i = 0; i < 64; i++) {
      assert.deepEqual(trace(vpm, max, i), trace(installed, max, i));
      cases++;
    }
  const probe = new Error("read setup");
  for (const Impl of [installed, vpm]) {
    const q = new Impl();
    q.max = 1;
    assert.throws(
      () =>
        q.go(() => {
          throw probe;
        }),
      (e) => e === probe,
    );
    let ran = false;
    q.go((cb) => {
      ran = true;
      cb();
    });
    assert.equal(ran, Impl === vpm);
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-slicer-"));
  try {
    const file = path.join(dir, "records");
    fs.writeFileSync(
      file,
      Buffer.from(Array.from({ length: 128 }, (_, i) => i)),
    );
    const fd = fs.openSync(file, "r");
    try {
      assert.deepEqual(await reads(vpm, fd), await reads(installed, fd));
    } finally {
      fs.closeSync(fd);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  await checkArchives({
    original: { pend: installed },
    queue: { pend: vpm },
    both: { pend: vpm, crc: require("../../../packages/vbuffer-crc32") },
  });
  await tests;
  console.log(
    cases,
    "queue traces, 128 serialized reads, thrown task recovery and 5 upstream tests passed",
  );
}
const timer = setTimeout(() => {
  console.error("queue checks timed out");
  process.exitCode = 1;
}, 30000);
check()
  .catch((e) => {
    console.error(e.stack);
    process.exitCode = 1;
  })
  .finally(() => clearTimeout(timer));
