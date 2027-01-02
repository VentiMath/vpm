"use strict";
// Each input is a production-only application install. Use fresh processes
// so module caching and the singleton registry cannot leak across samples.
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const assert = require("node:assert/strict");
const [reference, candidate] = process.argv.slice(2);
assert(reference && candidate, "Provide the npm Admin and VPM Admin application directories");
const dirs = [reference, candidate].map((dir) => path.resolve(dir));
const source = `
  const { performance } = require("node:perf_hooks");
  const name = process.argv[1];
  const start = performance.now();
  const { initializeApp, deleteApp } = require(name + "/app");
  const { getFirestore } = require(name + "/firestore");
  const app = initializeApp({projectId:"local-only-test"});
  const client = getFirestore(app);
  client.settings({ignoreUndefinedProperties:true});
  const jobs = client.collection("jobs");
  const due = jobs.where("due","<=","2024-01-01").orderBy("due").limit(1000).select("state","due");
  const count = jobs.where("state","==","queued").limit(1000).count();
  if (typeof count.get !== "function" || typeof due.get !== "function") process.exit(3);
  console.log(performance.now() - start);
  deleteApp(app).catch(error=>{console.error(error);process.exitCode=1;});
`;
const result = {};
for (const runtime of ["node", "bun"]) {
  const trial = (side) => {
    const name = side ? "vfirebase-admin" : "firebase-admin";
    const elapsed = Number(
      execFileSync(runtime, ["-e", source, name], {
        cwd: dirs[side],
        encoding: "utf8",
        timeout: 12000,
      }),
    );
    assert(elapsed > 0 && Number.isFinite(elapsed));
    return elapsed;
  };
  for (const side of [0, 1]) trial(side);
  const samples = [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 0],
    [0, 1],
    [1, 0],
    [0, 1],
    [0, 0],
  ].map((order) => ({ order, ms: order.map(trial) }));
  const median = (side) => {
    const times = samples
      .slice(1, -1)
      .map((row) => row.ms[row.order.indexOf(side)])
      .sort((a, b) => a - b);
    return (times[2] + times[3]) / 2;
  };
  result[runtime] = {
    version: execFileSync(runtime, ["--version"], { encoding: "utf8" }).trim(),
    referenceMs: median(0),
    candidateMs: median(1),
    samples,
  };
}
console.log(JSON.stringify(result, null, 2));
