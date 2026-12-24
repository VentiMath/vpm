"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  suite = "../../scripts/sass-helpers-conformance/";
const upstream = "sync-child-process",
  vpm = "vsync-child-process";
const dir = path.resolve(root, suite);
const clean = [];
function echo(size) {
  return {
    name: "Binary child round trip, " + size + " bytes",
    make(line) {
      const { SyncChildProcess } = require(
        line === upstream ? dir + "/node_modules/" + upstream : root,
      );
      const child = new SyncChildProcess(process.execPath, [
        "-e",
        "process.stdin.pipe(process.stdout)",
      ]);
      clean.push(() => {
        child.stdin.end();
        while (!child.next().done) {}
      });
      return () => {
        // The control transfers its input. Give both sides a fresh frame.
        child.stdin.write(Buffer.alloc(size, 113));
        let count = 0,
          last;
        do {
          const event = child.next();
          if (event.done || event.value.type !== "stdout")
            throw new Error("Unexpected echo process event");
          const bytes = event.value.data;
          count += bytes.length;
          last = bytes[bytes.length - 1];
        } while (count < size);
        return count + last;
      };
    },
    validate(value) {
      assert.equal(value, size + 113);
    },
  };
}
const compiler = {
  name: "Warm Sass 2.3 nested stylesheet",
  make(line) {
    const install = require(dir + "/fixture.cjs").fixture(
      dir,
      line === vpm ? [upstream] : [],
    );
    clean.push(() => install.close());
    const sass = install.load("sass-embedded");
    const c = sass.initCompiler();
    clean.push(() => c.dispose());
    const source =
      "$base: 4px; .editor { padding: $base; &__tool { margin: 2*$base; &:focus { color: red; } } }";
    return () => c.compileString(source).css;
  },
  validate(value) {
    assert.match(value, /margin: 8px/);
    assert.match(value, /\.editor__tool:focus/);
  },
};
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [echo(128), echo(4096), compiler],
    files: [
      "index.cjs",
      "worker.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vsync-message-port/index.cjs",
      suite + "fixture.cjs",
      suite + "package-lock.json",
    ],
    cleanup() {
      while (clean.length) clean.pop()();
    },
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
