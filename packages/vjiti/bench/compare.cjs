"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/astryx-conformance/themes/",
  upstream = "jiti",
  vpm = "vjiti";
const directory = path.resolve(root, fixture);
const src = pathToFileURL(path.join(directory, "cli.mjs")).href;
const theme = path.join(directory, "palette.ts"),
  plugin = pathToFileURL(path.join(directory, "plugin.mjs")).href;
function loader(line, options) {
  return require(
    line === upstream ? path.join(directory, "node_modules/jiti") : root,
  ).createJiti(src, options);
}
const cases = [
  {
    name: "Resolve extensionless palette",
    make(line) {
      const j = loader(line, { moduleCache: false, jsx: true });
      return () => j.resolve("./palette");
    },
    validate(value) {
      a.equal(value, theme);
    },
  },
  {
    name: "Load TypeScript theme without module cache",
    async: true,
    make(line) {
      const j = loader(line, { moduleCache: false, jsx: true, fsCache: false });
      return async () => {
        const result = await j.import(theme, { default: true });
        return (
          result.name + " " + result.tokens.accent + " " + result.tokens.space
        );
      };
    },
    validate(value) {
      a.equal(value, "demo #226655 8");
    },
  },
  {
    name: "Load plugin URL without module cache",
    async: true,
    make(line) {
      const j = loader(line, { moduleCache: false, fsCache: false });
      return async () => {
        const mod = await j.import(plugin);
        return (mod.default ?? mod).handler(20).width;
      };
    },
    validate(value) {
      a.equal(value, 20);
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
      ...["package-lock.json", "tokens.ts", "palette.ts", "plugin.mjs"].map(
        (f) => fixture + f,
      ),
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
