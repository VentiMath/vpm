"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  { PassThrough, Writable } = require("node:stream"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/cli-width-conformance/",
  upstream = "@clack/prompts",
  vpm = "vclack-prompts";
const load = (line) =>
  require(
    line === upstream
      ? path.resolve(root, fixture, "node_modules", upstream)
      : root,
  );
function print(name, write, expected) {
  return {
    name,
    make(line) {
      const api = load(line);
      let data;
      const terminal = {
        output: {
          columns: 60,
          rows: 18,
          isTTY: false,
          write(str) {
            data += str;
            return true;
          },
        },
      };
      return () => {
        data = "";
        write(api, terminal);
        return data;
      };
    },
    validate(value) {
      assert.match(value, expected);
    },
  };
}
const options = [
  { value: "start", label: "Starter", hint: "Empty project" },
  { value: "docs", label: "Docs" },
  { value: "dashboard", label: "Dashboard" },
];
const cases = [
  print(
    "Two status lines",
    (api, t) => {
      api.log.info("Checking components", t);
      api.log.success("Ready", t);
    },
    /Checking components[\s\S]*Ready/,
  ),
  print(
    "Setup note with wrapped path",
    (api, t) =>
      api.note(
        "Create your template in src/pages. You can also use a subdirectory.\n  Install the theme",
        "Setup",
        t,
      ),
    /src\/pages[\s\S]*Install the theme/,
  ),
  {
    name: "Choose next template and submit",
    async: true,
    make(line) {
      const api = load(line);
      return async () => {
        const input = Object.assign(new PassThrough(), {
          isTTY: true,
          setRawMode() {
            return this;
          },
        });
        const output = Object.assign(
          new Writable({
            write(chunk, _, cb) {
              cb();
            },
          }),
          { isTTY: true, columns: 68, rows: 18 },
        );
        try {
          const p = api.select({
            message: "Template?",
            input,
            output,
            options,
          });
          await new Promise((r) => setImmediate(r));
          input.write("\x1b[B");
          input.write("\r");
          return await p;
        } finally {
          input.destroy();
          output.end();
        }
      };
    },
    validate(v) {
      assert.equal(v, "docs");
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
      "../vclack-core/index.cjs",
      "../vfast-wrap-ansi/index.cjs",
      "../vfast-string-width/index.cjs",
      "../vsisteransi/index.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
