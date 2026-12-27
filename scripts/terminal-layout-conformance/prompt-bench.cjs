"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { PassThrough } = require("node:stream");
const { createRequire } = require("node:module");
const { setImmediate: drain } = require("node:timers/promises");
const { load } = require("./callers.cjs");
const control = createRequire(path.join(__dirname, "prompts/package.json"));

module.exports = function compare(root, target) {
  const core = target === "core";
  const upstream = "@inquirer/" + target;
  const vpm = "vinquirer-" + target;
  const config = {
    message: 'Do you wish to save "public" as the worker directory?',
    theme: { prefix: "\x1b[93m?\x1b[39m" },
  };
  const cases = [
    ["Default answer at 80 columns", 80, "\r", true],
    ["Decline at 12 columns", 12, "n\r", false],
    ["Typed yes at 45 columns", 45, "yes\r", true],
  ].map(([name, columns, keys, expected]) => ({
    name,
    async: true,
    make(line) {
      const lib = line === upstream ? control(upstream) : require(root);
      // The core comparison holds the confirmation view constant on both sides.
      const ask = core
        ? load(control.resolve("@inquirer/confirm"), { "@inquirer/core": lib })
            .default
        : lib.default;
      return async () => {
        const input = new PassThrough();
        const output = Object.assign(new PassThrough(), {
          columns,
          rows: 25,
          isTTY: true,
        });
        let bytes = 0;
        output.on("data", (chunk) => {
          bytes += chunk.length;
        });
        const task = ask(config, { input, output });
        input.write(keys);
        const answer = await task;
        // Let pending stream shutdown finish between sessions.
        await drain();
        const ended = output.writableEnded;
        input.destroy();
        output.destroy();
        return { answer, bytes, ended };
      };
    },
    validate({ answer, bytes, ended }) {
      assert.equal(answer, expected);
      assert.ok(bytes > config.message.length);
      assert.equal(ended, true);
    },
  }));
  const dir = "../../scripts/terminal-layout-conformance/";
  const engine = [
    "index.cjs",
    "hooks.cjs",
    "screen.cjs",
    "theme.cjs",
    "package.json",
    "PROVENANCE.json",
  ];
  return require("../bench-process.cjs").run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      ...(core
        ? engine
        : [
            "index.cjs",
            "package.json",
            "PROVENANCE.json",
            ...engine.map((name) => "../vinquirer-core/" + name),
          ]),
      "bench/compare.cjs",
      dir + "prompt-bench.cjs",
      dir + "callers.cjs",
      dir + "prompts/package-lock.json",
    ],
  });
};
