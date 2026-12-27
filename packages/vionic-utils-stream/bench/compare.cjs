"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/env-paths-conformance/";
const upstream = "@ionic/utils-stream",
  vpm = "vionic-utils-stream";
const installed = require(
  path.resolve(root, fixture, "node_modules", upstream),
);
const version = Buffer.from("8.2.0\n");
const log = Array.from({ length: 64 }, (_, i) =>
  Buffer.alloc(1024, 65 + (i % 26)),
);
const end = (sink) => new Promise((resolve) => sink.end(resolve));
function capture(name, frames, failed) {
  const expected = Buffer.concat(frames).toString();
  return {
    name,
    async: true,
    make(side) {
      const { WritableStreamBuffer: Sink } =
        side === upstream ? installed : require(root);
      return async () => {
        const out = new Sink(),
          err = new Sink(),
          combined = new Sink();
        for (let i = 0; i < frames.length; i++) {
          const piece = frames[i];
          (failed && i % 4 === 3 ? err : out).write(piece);
          combined.write(piece);
        }
        await Promise.all([end(out), end(err), end(combined)]);
        return (failed ? combined : out).consume().toString();
      };
    },
    validate(result) {
      assert.equal(result, expected);
    },
  };
}
const all = Buffer.concat(log);
const partial = {
  name: "64 KiB in 64 partial reads",
  async: true,
  make(side) {
    const { WritableStreamBuffer: Sink } =
      side === upstream ? installed : require(root);
    return async () => {
      const sink = new Sink();
      sink.write(all);
      await end(sink);
      const blocks = [];
      for (let i = 0; i < 64; i++) blocks.push(sink.consume(1024));
      return blocks;
    };
  },
  validate(result) {
    assert.deepEqual(result, log);
  },
};
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      capture("Tool version, three output buffers", [version], false),
      capture("Failed build, 64 KiB combined output", log, true),
      partial,
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
