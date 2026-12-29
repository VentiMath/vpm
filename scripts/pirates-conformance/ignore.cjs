"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { local, batch } = require("./batch.cjs");
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const ref = local("micromatch"),
  vpm = candidate("vpicomatch");
const load = (matcher) =>
  rebind(local.resolve("jscodeshift/src/ignoreFiles.js"), {
    micromatch: matcher,
  });
const paths = [];
for (const base of [
  "",
  "src/",
  "./src/",
  "/work/src/",
  ".hidden/",
  "apps/v1/",
  "node_modules/",
  "pkg/node_modules/",
  "build/",
  "test/",
  "js/",
  "lib/",
  "fixtures/",
  "src/fixtures/",
])
  for (const file of [
    "foo",
    "bar",
    "app",
    "app1",
    "app3",
    "app4",
    "app10",
    "foo.test",
    "a.spec",
    ".index",
    "test",
    "test1",
    "generated",
    "pkg",
    "_temp",
    "dir",
    "example",
  ])
    for (const ext of [
      "",
      ".js",
      ".tsx",
      ".ts",
      ".jsx",
      ".json",
      ".d.ts",
      "/",
      ".md",
    ])
      paths.push(base + file + ext);
const pats = [
  "**/node_modules/**",
  "node_modules/",
  "build/",
  "fixtures/",
  "src/",
  "./src/",
  "src/**",
  "**/fixtures/**/*.{js,ts}",
  "**/.*",
  "app*",
  "*.d.ts",
  "*.spec.{js,ts}",
  "**/*.test.*",
  "**/*.js",
  "**/*.{js,jsx,ts,tsx}",
  "**/app{1..3}.tsx",
  "**/app{1..10}.tsx",
  "**/app[0-9].tsx",
  "src/**/!(*.spec).ts",
  "**/@(foo|bar).js",
  "!(foo).js",
  "**/+(foo|test).js",
  "**/(foo|bar).js",
  "**/foo?(.*).js",
  "**/{foo,{bar,test}}.js",
  "**.md",
  ".hidden",
  "!build",
  "!node_modules/",
  "/node_modules",
  "src/**/*",
  "**/*",
  ["**/*.js", "!src/foo.js"],
  ["node_modules/", "*.d.ts", "*.test.*", "**/*.md"],
];

const ranges = "**/app{1..10}.tsx",
  exclude = "!(foo).js";
function compare() {
  let same = 0;
  const deltas = new Map();
  for (const pattern of pats) {
    const before = load(ref),
      after = load(vpm);
    before.add(pattern);
    after.add(pattern);
    for (const file of paths) {
      const a = before.shouldIgnore(file),
        b = after.shouldIgnore(file);
      if (a === b) {
        same++;
        continue;
      }
      if (pattern === ranges) assert.match(file, /(^|\/)app(3|4|10)\.tsx$/);
      else if (pattern === exclude) assert.match(file, /(^|\/)foo\.test\.js$/);
      else assert.fail(JSON.stringify({ pattern, file, a, b }));
      assert.equal(a, false);
      assert.equal(b, true);
      deltas.set(pattern, (deltas.get(pattern) || 0) + 1);
    }
  }
  assert.deepEqual(
    [...deltas],
    [
      [ranges, 39],
      [exclude, 13],
    ],
  );
  console.log(
    same,
    "equal decisions, 39 numeric range and 13 negated group differences",
  );
}
function files() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-ignore-"));
  try {
    const rules = path.join(dir, "rules");
    fs.writeFileSync(
      rules,
      "# generated\r\nbuild/\r\n*.test.js\r\n**/fixtures/**/*.{js,ts}\r\n",
    );
    const read = (api) => {
      const f = load(api);
      assert.equal(f.shouldIgnore("build/a.js"), false);
      f.addFromFile(rules);
      assert.equal(f.shouldIgnore("build/a.js"), true);
      assert.equal(f.shouldIgnore("src/ok.js"), false);
      f.add([".hidden", "node_modules/"]);
      return paths.map(f.shouldIgnore);
    };
    assert.deepEqual(read(vpm), read(ref));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
// Optional local audit. Emit counts only, so reports contain no paths or rules.
function audit(repo, revision) {
  const git = (...args) =>
    require("node:child_process").execFileSync("git", ["-C", repo, ...args], {
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
    });
  const sha = git(
    "rev-parse",
    "--verify",
    "--end-of-options",
    revision + "^{commit}",
  ).trim();
  const names = git("ls-tree", "-r", "-z", "--name-only", sha)
    .split("\0")
    .filter(Boolean);
  const rules = git("show", sha + ":.gitignore")
    .split(/\r?\n/)
    .filter((line) => line && line[0] !== "#");
  function run(groups) {
    let matches = 0,
      decisions = 0,
      differences = 0;
    for (const group of groups) {
      const a = load(ref),
        b = load(vpm);
      a.add(group);
      b.add(group);
      for (const file of names)
        for (const name of [file, "/repo/" + file]) {
          const result = a.shouldIgnore(name);
          matches += Number(result);
          differences += Number(b.shouldIgnore(name) !== result);
          decisions++;
        }
    }
    return { decisions, matches, differences };
  }
  const combined = run([rules]),
    individual = run(rules);
  console.log({
    files: names.length,
    rules: rules.length,
    combined,
    individual,
  });
  assert.equal(combined.differences + individual.differences, 0);
}
async function main() {
  if (process.argv[2] === "--audit")
    audit(process.argv[3], process.argv[4] || "HEAD");
  compare();
  files();
  const run = (matcher) =>
    batch(local("graceful-fs"), local("neo-async"), { matcher });
  assert.deepEqual(await run(vpm), await run(ref));
  console.log(
    "Ignore file, added rules and jscodeshift runner matched. Excluded TypeScript file untouched.",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
