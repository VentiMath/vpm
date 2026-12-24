"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict"),
  { Worker } = require("node:worker_threads");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/sass-helpers-conformance/";
const upstream = "sync-message-port",
  vpm = "vsync-message-port";
const reference = require.resolve(
    path.join(root, fixture, "node_modules/sync-message-port"),
  ),
  candidate = require.resolve("../index.cjs");
const cleanup = [];
function channel(line, remote = false) {
  const implementation = line === upstream ? reference : candidate;
  const { SyncMessagePort: P } = require(implementation);
  const { port1, port2 } = P.createChannel();
  const tx = new P(port1);
  cleanup.push(() => tx.close());
  if (!remote) {
    const rx = new P(port2);
    cleanup.push(() => rx.close());
    return { tx, rx };
  }
  const worker = new Worker(path.join(__dirname, "echo.cjs"), {
    workerData: { implementation, port: port2 },
    transferList: [port2],
  });
  cleanup.push(() => worker.terminate());
  return { tx, rx: tx };
}
const cases = [
  {
    name: "Empty nonblocking poll",
    make(line) {
      const { rx } = channel(line);
      return () => rx.receiveMessageIfAvailable();
    },
    validate(value) {
      a.equal(value, undefined);
    },
  },
  {
    name: "Queued exit notice",
    make(line) {
      const { tx, rx } = channel(line);
      const event = { type: "exit", code: 7 };
      return () => {
        tx.postMessage(event);
        return rx.receiveMessage();
      };
    },
    validate(value) {
      a.equal(value.code, 7);
    },
  },
  {
    name: "Worker round trip, 4 KiB transferred",
    make(line) {
      const { tx, rx } = channel(line, true);
      const wait = { timeout: 5000 };
      let frame = { type: "stdout", data: new Uint8Array(4096).fill(104) };
      return () => {
        tx.postMessage(frame, [frame.data.buffer]);
        frame = rx.receiveMessage(wait);
        return frame.data[4095];
      };
    },
    validate(n) {
      a.equal(n, 104);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "bench/echo.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    for (const fn of cleanup) await fn();
  });
