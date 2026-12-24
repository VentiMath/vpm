"use strict";
const a = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { folder, verify, fixture, populate, patterns } = require("./caller.cjs");
const site = require("tinyglobby"),
  latest = require("tinyglobby-current"),
  g = require(folder("vtinyglobby"));
async function compare() {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "vtiny-caller-"));
  try {
    const files = fixture.concat([
      "index.html",
      "public/help.html",
      "dist/client.html",
      "coverage/test.html",
      "__tests__/test.html",
      "node_modules/pkg/index.html",
      "public/diagram.svg",
      ".draft/a.html",
      "other/terms.html",
    ]);
    populate(cwd, files);
    const deny = [
      "**/dist/**",
      "**/node_modules/**",
      "**/__tests__/**",
      "**/coverage/**",
    ];
    const checks = [
      ["**/*.html", { absolute: true, ignore: deny }],
      [
        cwd + "/src/**/*.{tsx,ts}",
        { absolute: true, ignore: deny, expandDirectories: false },
      ],
      [
        [cwd + "/src/**/*", "!**/*.test.*"],
        { dot: true, absolute: true, expandDirectories: false, ignore: deny },
      ],
      ["./src/**/*.ts", { expandDirectories: false, ignore: ["node_modules"] }],
      ["src/app/*", { onlyFiles: false }],
      ["src/components", { deep: 1, onlyDirectories: true }],
      ["src/**/*.SVG", { caseSensitiveMatch: false }],
      ["src/**/!(*.test).tsx", { expandDirectories: false }],
      ["src/one space/*.ts", {}],
      ["**/*.{css,svg,html}", { ignore: deny }],
      ["**/*", { followSymbolicLinks: false, onlyDirectories: true }],
      [["src/**/*", "!src/components/**"], { onlyFiles: false }],
      ["*.html", {}],
      ["src", {}],
      [".", {}],
      ["", {}],
      [[], {}],
      ["!src/**", {}],
      ...patterns.filter(([p]) => typeof p !== "string" || !p.includes("\\(")),
    ];
    let total = 0;
    for (const [spec, { cwdOffset, ...options }] of checks) {
      const opts = {
        cwd: cwdOffset ? path.join(cwd, cwdOffset) : cwd,
        ...options,
      };
      const expected = latest.globSync(spec, opts).sort();
      a.deepEqual(
        site.globSync(spec, opts).sort(),
        expected,
        JSON.stringify(spec),
      );
      a.deepEqual(
        g.globSync(spec, opts).sort(),
        expected,
        JSON.stringify(spec),
      );
      a.deepEqual(
        (await g.glob(spec, opts)).sort(),
        expected,
        JSON.stringify(spec),
      );
      total++;
    }
    const literal = "src/app/\\(control-panel\\)/**/*.ts*";
    const expected = fixture
      .filter((p) => p.startsWith("src/app/(control-panel)/"))
      .sort();
    a.deepEqual(site.globSync(literal, { cwd }), []);
    for (const api of [latest, g])
      a.deepEqual((await api.glob(literal, { cwd })).sort(), expected);
    for (const p of [
      ...files,
      literal,
      "*.js",
      "**/*.html",
      "a/#x?",
      "[range]",
      "a@b!(x)",
      "!test",
      "!",
      "f\\*",
      "a/{x,y}",
      "plain.ts",
    ]) {
      for (const f of [
        "escapePath",
        "convertPathToPattern",
        "isDynamicPattern",
      ])
        a.equal(g[f](p), latest[f](p), p);
    }
    console.log(
      total,
      "file selections matched both controls. Literal routes matched 0.2.17.",
    );
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}
compare()
  .then(() => verify("glob"))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
