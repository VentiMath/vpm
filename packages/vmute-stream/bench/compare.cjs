"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/terminal-layout-conformance/",
  upstream = "mute-stream",
  vpm = "vmute-stream";
// Rotate different chunks as readline does. A single constant replacement
// input lets some engines reuse the same result across timed invocations.
const chunks = [
  "n",
  "yes",
  "public",
  "worker directory",
  "setup",
  "one two",
  "run!",
  "abc",
];
const cases = [
  [
    "Inquirer output setup and end",
    (Ctor) => () => {
      const stream = new Ctor();
      let ended = false;
      stream.on("end", () => {
        ended = true;
      });
      stream.mute();
      stream.end();
      return ended;
    },
    true,
  ],
  [
    "Suppress a line of echo",
    (Ctor) => {
      const streams = Array.from({ length: 8 }, () => {
        const s = new Ctor();
        s.mute();
        return s;
      });
      let i = 0;
      return () => streams[i++ & 7].write("answer");
    },
    true,
  ],
  [
    "Redraw and mute again",
    (Ctor) => {
      const stream = new Ctor();
      let last;
      stream.on("data", (s) => {
        last = s;
      });
      stream.mute();
      return () => {
        stream.unmute();
        stream.write("\x1b[2K? Save worker directory? (Y/n)");
        stream.mute();
        stream.write("y");
        return last;
      };
    },
    "\x1b[2K? Save worker directory? (Y/n)",
  ],
  [
    "Optional masking of changing input",
    (Ctor) => {
      const stream = new Ctor({ replace: "*" });
      let last;
      stream.on("data", (s) => {
        last = s;
      });
      stream.mute();
      let i = 0;
      for (const chunk of chunks) {
        stream.write(chunk);
        assert.equal(last, "*".repeat(chunk.length));
      }
      return () => {
        stream.write(chunks[i++ & 7]);
        return last;
      };
    },
    /^\*+$/,
    "mute",
  ],
].map(([name, build, expected, control = "prompts"]) => ({
  name,
  make(line) {
    const Ctor =
      line === upstream
        ? require(
            path.resolve(root, fixture, control, "node_modules", upstream),
          )
        : require(root);
    return build(Ctor);
  },
  validate(value) {
    if (expected instanceof RegExp) assert.match(value, expected);
    else assert.equal(value, expected);
  },
}));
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
      fixture + "prompts/package-lock.json",
      fixture + "mute/package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
