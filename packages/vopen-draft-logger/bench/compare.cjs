"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  a = require("node:assert/strict");
const upstream = "@open-draft/logger",
  vpm = "vopen-draft-logger";
const fixture = "../../scripts/testing-library-conformance/logger-control/";
const load = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
delete process.env.DEBUG;
delete process.env.LOG_LEVEL;
function check(line) {
  return (line === upstream ? load(upstream) : require("../index.cjs")).Logger;
}
const cases = [
  {
    name: "Child logger",
    make(line) {
      const log = new (check(line))("worker");
      return () => log.extend("fetch");
    },
    validate(log) {
      a.equal(typeof log.info, "function");
    },
  },
  {
    name: "Silent request",
    make(line) {
      const log = new (check(line))("worker:fetch"),
        item = { method: "GET" };
      return () => {
        log.info("dispatching %s", item.method, item);
        return item;
      };
    },
    validate(x) {
      a.equal(x.method, "GET");
    },
  },
  {
    name: "Request setup",
    make(line) {
      const parent = new (check(line))("worker");
      return () => {
        const request = parent.extend("request");
        request.info("GET %s", "/paper");
        request.only(() => a.fail("disabled"));
        return request;
      };
    },
    validate(x) {
      a.equal(typeof x.only, "function");
    },
  },
  {
    name: "Enabled callback",
    make(line) {
      process.env.DEBUG = "worker";
      const log = new (check(line))("worker:fetch");
      let count = 0;
      const increment = () => {
        count++;
      };
      return () => {
        log.only(increment);
        return count;
      };
    },
    validate(n) {
      a.ok(n > 0);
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
      "bench/compare.cjs",
      "PROVENANCE.json",
      fixture + "package-lock.json",
      "../vis-node-process/index.cjs",
      "../voutvariant/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
