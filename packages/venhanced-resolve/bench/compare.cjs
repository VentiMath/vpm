"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/tailwind-resolve-conformance/";
const upstream = "enhanced-resolve",
  vpm = "venhanced-resolve";
const { configure, project } = require(
  path.join(root, fixture, "requests.cjs"),
);
const reference = require(
    path.join(root, fixture, "node_modules/enhanced-resolve"),
  ),
  candidate = require("../index.cjs");
const app = project();
function find(r, q) {
  let value;
  r.resolve({}, app.base, q, {}, (err, file) => {
    if (err) throw err;
    value = file;
  });
  return value;
}
const cases = [
  ["Local stylesheet", "style", "./tables.css"],
  ["Package export", "style", "tailwindcss/preflight.css"],
  ["Plugin entry", "import", "@tailwindcss/typography"],
].map(([name, kind, spec]) => ({
  name,
  make(line) {
    const r = configure(line === upstream ? reference : candidate, kind);
    return () => find(r, spec);
  },
  validate(value) {
    a.equal(value, find(configure(reference, kind), spec));
  },
}));
for (const warm of [true, false]) {
  const group = (api) => ({
    style: configure(api, "style"),
    import: configure(api, "import"),
  });
  const batch = (resolvers) =>
    app.run.map(([kind, spec]) => find(resolvers[kind], spec));
  cases.push({
    name: warm
      ? "Eleven warm requests"
      : "Two fresh resolvers and eleven requests",
    make(line) {
      const api = line === upstream ? reference : candidate;
      if (!warm) return () => batch(group(api));
      const resolvers = group(api);
      return () => batch(resolvers);
    },
    validate(value) {
      a.deepEqual(value, batch(group(reference)));
    },
  });
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "filesystem.cjs",
      "maps.cjs",
      "lookup.cjs",
      "package.json",
      "PROVENANCE.json",
      "../vtapable/index.cjs",
      "bench/compare.cjs",
      fixture + "requests.cjs",
      fixture + "package-lock.json",
      fixture + "styles/package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(app.close);
