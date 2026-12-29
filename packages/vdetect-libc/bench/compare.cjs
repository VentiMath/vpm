"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/vite-react-conformance/";
const source = require("node:module").createRequire(
  path.resolve(root, base, "package.json"),
);
const upstream = "detect-libc",
  vpm = "vdetect-libc";
function load(side) {
  return side === vpm ? require(root) : source(upstream);
}
const {
  factory,
  image,
  linux,
  glibc,
  musl,
} = require("../test/linux.fixture.cjs");
function detector(side, loader) {
  const exe = Buffer.alloc(16384);
  exe.set(image(loader));
  const env = linux({ exe });
  const start = factory(
    side === vpm ? require.resolve(root) : source.resolve(upstream),
    env,
  );
  const d = start();
  const kind = loader === musl ? "musl" : "glibc";
  a.equal(d.familySync(), kind);
  a.equal(d.familySync(), kind);
  a.equal(env.stats.exe, 1);
  a.equal(start().familySync(), kind);
  a.equal(env.stats.exe, 2);
  return start;
}
const cases = [
  ...[glibc, musl].map((loader) => ({
    name: loader === glibc ? "Fresh glibc detector" : "Fresh musl detector",
    make(side) {
      const start = detector(side, loader);
      return () => start().familySync();
    },
    validate(value) {
      a.equal(value, loader === glibc ? "glibc" : "musl");
    },
  })),
  {
    name: "Reuse Linux family",
    make(side) {
      const d = detector(side, musl)();
      d.familySync();
      return () => (d.familySync() === d.MUSL ? "musl" : "gnu");
    },
    validate(value) {
      a.equal(value, "musl");
    },
  },
  {
    name: "Current host lookup",
    make(side) {
      const d = load(side);
      return () => d.familySync();
    },
    validate(value) {
      a.equal(value, source(upstream).familySync());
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
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "probe.cjs",
      "test/linux.fixture.cjs",
      base + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
