"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/native-run-conformance/";
const upstream = "pend",
  vpm = "vpend";
const control = require(path.resolve(root, dir, "node_modules/pend"));
function measure(name, work) {
  const expected = work(control);
  return {
    name,
    make(side) {
      const Queue = side === upstream ? control : require(root);
      return () => work(Queue);
    },
    validate(out) {
      assert.deepEqual(out, expected);
    },
  };
}
function serial(Queue) {
  const q = new Queue();
  q.max = 1;
  let next;
  const begin = (done) => {
    next = done;
  };
  for (let i = 0; i < 16; i++) {
    q.go(begin);
    next();
  }
  return q.pending;
}
function burst(Queue) {
  const q = new Queue();
  q.max = 1;
  let next,
    count = 0,
    waited = false;
  for (let i = 0; i < 32; i++)
    q.go((done) => {
      count++;
      next = done;
    });
  q.wait(() => {
    waited = true;
  });
  while (q.pending) next();
  return [count, waited];
}
function drain(Queue) {
  const q = new Queue();
  q.max = 1;
  const release = q.hold();
  let count = 0;
  const skip = (done) => {
    count++;
    done();
  };
  for (let i = 0; i < 256; i++) q.go(skip);
  release();
  return [count, q.pending];
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure("16 sequential reads", serial),
      measure("32 outstanding reads", burst),
      measure("256 cancelled reads", drain),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
