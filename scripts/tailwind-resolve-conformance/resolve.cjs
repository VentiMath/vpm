"use strict";
const path = require("node:path"),
  a = require("node:assert/strict"),
  { configure, project } = require("./requests.cjs");
const candidate = process.env.VPM_LEAF_INSTALL
  ? require("node:module").createRequire(
      path.join(process.env.VPM_LEAF_INSTALL, "package.json"),
    )("venhanced-resolve")
  : require("../../packages/venhanced-resolve");
function observe(resolver, base, spec) {
  let result,
    count = 0;
  resolver.resolve({}, base, spec, {}, (error, file, details) => {
    count++;
    result = error
      ? null
      : [file, details.path, details.query, details.fragment];
  });
  a.equal(count, 1);
  if (result) a.equal(resolver.resolveSync({}, base, spec), result[0]);
  else a.throws(() => resolver.resolveSync({}, base, spec));
  return result;
}
const example = project();
try {
  const requests = [...example.run];
  for (const kind of ["style", "import", "require"]) {
    for (const spec of [
      "tailwindcss",
      "tailwindcss/theme",
      "tailwindcss/plugin",
      "tailwindcss/unknown",
      "./base",
      "./print.css?inline#section",
      "../plugins/icons",
      "../plugins/missing",
      "palette",
      "palette/hidden",
      "palette/common",
      "palette/styles/gold",
      "@absent/styles",
      "./not-found.css",
    ])
      requests.push([kind, spec]);
  }
  for (const fixture of [__dirname, path.join(__dirname, "current")]) {
    const api = require(path.join(fixture, "node_modules/enhanced-resolve"));
    const pair = Object.fromEntries(
      ["style", "import", "require"].map((k) => [
        k,
        [configure(api, k), configure(candidate, k)],
      ]),
    );
    for (let i = 0; i < requests.length; i++) {
      const [kind, spec] = requests[i],
        [original, ours] = pair[kind];
      const expected = observe(original, example.base, spec);
      if (i < example.run.length) a.ok(expected, spec);
      for (let pass = 0; pass < 2; pass++)
        a.deepEqual(
          observe(ours, example.base, spec),
          expected,
          kind + " " + spec,
        );
    }
    console.log(
      requests.length,
      "lookup decisions matched",
      require(path.join(fixture, "package.json")).dependencies[
        "enhanced-resolve"
      ],
      "with warm repeats and sync/callback parity",
    );
  }
} finally {
  example.close();
}
