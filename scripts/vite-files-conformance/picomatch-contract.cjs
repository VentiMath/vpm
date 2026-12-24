"use strict";
const a = require("node:assert/strict"),
  { verify, folder } = require("./caller.cjs");
const installed = require("picomatch"),
  current = require("picomatch-current"),
  candidate = require(folder("vpicomatch"));
const patterns = [
  "**/*",
  "src/*",
  "src/**",
  "*.ts",
  "**/*.ts",
  "src/**/!(*.test).tsx",
  "**/!(*.test).{ts,tsx}",
  "**/*.{ts,tsx}",
  "**/*.test.*",
  "**/*.test.ts?(x)",
  "**/components/**/*.tsx",
  "src/app/\\(control-panel\\)/**/*",
  "src/**/*.tsx",
  "**/*.svg?react",
  "**/*.svg\\?react",
  "**/.env",
  "**/.env.*",
  "**/*.{crt,pem}",
  "**/.git/**",
  "**/node_modules/**",
  "**/src/**/*.{js,jsx,ts,tsx}",
  "**/src/@(app|components)/**",
  "**/@*/*",
  "**/[a-z]*/index.ts",
  "src/**/index.ts",
  "**/src/**/*",
  "**/index.{ts,tsx}",
  "**/*.{css,scss}",
  "**/*.d.ts",
  "**/src/app/(public)/**",
  "**/x/**/y/**",
  "**/.*/**",
  "!**/*.js",
  "**/.*",
  "**/*.*",
  "**/*.{pem,crt}/**",
  "src/[[:alpha:]]*",
  "**/*.json",
  "{src,tools}/**/*",
  "src/**/foo/[a-c]?.ts",
  "./src/**/*",
  "src/@*/**",
  "src/**/+(abc|index).ts",
];
const paths = [
  "",
  "/",
  "/repo/",
  "src/",
  "src/app/",
  "src/.hidden/",
  "src/node_modules/",
  "src/@foo/",
  "src/other/",
  "src/app/(public)/",
  "src/app/(control-panel)/",
].flatMap((root) =>
  [
    ".env",
    ".env.local",
    "x",
    ".git",
    ".git/config",
    "xx.crt",
    "xx.CRT",
    "abc.ts",
    "x.tsx",
    "x.test.tsx",
    "index.ts",
    "index.tsx",
    "index.TSX",
    "a.svg?react",
    "a.svg-react",
    "abc.js",
    "abc.js/",
    "foo/",
    "foo",
    "node_modules",
    "node_modules/",
    "node_modules/x.js",
    "x.json",
    ".a.ts",
    "index.d.ts",
    "example.css",
    "foo/a1.ts",
    "a.pem",
    "",
  ].map((s) => root + s),
);
let comparisons = 0;
for (const pattern of patterns) {
  for (const opt of [
    {},
    { dot: true },
    { dot: true, nocase: true },
    { posix: true },
  ]) {
    const old = installed(pattern, opt),
      latest = current(pattern, opt),
      match = candidate(pattern, opt);
    for (const path of paths) {
      const expected = latest(path);
      a.equal(match(path), expected, JSON.stringify({ pattern, opt, path }));
      a.equal(
        old(path),
        expected,
        JSON.stringify({ pattern, opt, path, reference: "app" }),
      );
      comparisons++;
    }
  }
}
for (const pattern of [
  ...patterns,
  "dir/",
  "/src/**/*",
  "!./src/**/*.js",
  "./a/b",
  "./*.ts",
  "a/{a/b,c}/d",
  "../app/!(x)",
  "src/\\(public\\)/a",
]) {
  for (const opt of [{}, { parts: true }, { scanToEnd: true }]) {
    a.deepEqual(candidate.scan(pattern, opt), current.scan(pattern, opt));
  }
}
console.log("File filter comparisons", comparisons);
verify("matcher").catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
