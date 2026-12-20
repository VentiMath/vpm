"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const api = require(process.env.VLOGGER_ENTRY || "../index.cjs");
const { Logger, LogLevel, setLogLevel, setUserLogHandler } = api;
const quiet = (name) => {
  const logger = new Logger(name);
  logger.logHandler = () => {};
  return logger;
};

test("existing clients receive broadcasts, later clients start with fresh defaults", () => {
  const a = quiet("a"),
    b = quiet("b"),
    seen = [];
  a.logLevel = LogLevel.DEBUG;
  setLogLevel("warn");
  setUserLogHandler((e) => seen.push(e.type));
  const c = quiet("c");
  assert.deepEqual([a.logLevel, b.logLevel, c.logLevel], [3, 3, 2]);
  assert.equal(c.userLogHandler, null);
  b.setLogLevel("debug");
  a.info();
  b.info();
  c.info();
  setLogLevel(LogLevel.INFO);
  a.info();
  b.debug();
  assert.deepEqual(seen, ["b", "a"]);
  setUserLogHandler(null);
  assert.equal(b.userLogHandler, null);
});
test("suppressed diagnostics never inspect payloads", () => {
  const l = new Logger("quiet");
  let reads = 0;
  const value = {
    toJSON() {
      reads++;
      return 1;
    },
  };
  setUserLogHandler(() => assert.fail("suppressed"), { level: "warn" });
  l.setLogLevel("silent");
  l.info(value);
  setUserLogHandler(() => assert.fail("silent"));
  l.error(value);
  assert.equal(reads, 0);
  setUserLogHandler(null);
});
test("messages keep the original arguments, even if formatting fails", () => {
  const l = quiet("app"),
    rows = [];
  l.setLogLevel("silent");
  setUserLogHandler((entry) => rows.push(entry), { level: "debug" });
  const cycle = {};
  cycle.self = cycle;
  const broken = {
    toJSON() {
      throw Error("no");
    },
  };
  const args = [
    "ok",
    false,
    0,
    1.5,
    "",
    null,
    undefined,
    { a: 1 },
    [2],
    cycle,
    1n,
    Symbol(),
    () => {},
    broken,
    Error("oops"),
  ];
  l.log(...args);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].level, "verbose");
  assert.equal(rows[0].type, "app");
  assert.equal(rows[0].message, 'ok false 0 1.5 {"a":1} [2] oops');
  assert.equal(rows[0].args.length, args.length);
  args.forEach((value, i) => assert.equal(rows[0].args[i], value));
  setUserLogHandler(null);
});
test("custom handlers see every raw call, in order and with their receiver", () => {
  const l = quiet("auth"),
    output = [];
  l.setLogLevel("silent");
  function record(target, level, ...args) {
    assert.equal(this, l);
    assert.equal(target, l);
    output.push([level, ...args]);
  }
  l.logHandler = record;
  l.userLogHandler = function (...args) {
    output.push("user");
    record.call(this, ...args);
    this.userLogHandler = null;
  };
  l.debug(1);
  l.log(2);
  l.info(3);
  l.warn(4);
  l.error(5);
  assert.deepEqual(output, [
    "user",
    [0, 1],
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
  ]);
});
test("local opt-out and new global handlers replace one another", () => {
  const a = quiet("a"),
    b = quiet("b"),
    out = [];
  setUserLogHandler((e) => out.push(e.type));
  a.userLogHandler = null;
  a.error();
  b.error();
  setUserLogHandler((e) => out.push(e.level));
  a.warn();
  b.warn();
  setUserLogHandler(null);
  a.error();
  b.error();
  assert.deepEqual(out, ["b", "warn", "warn"]);
});
test("bad configuration cannot corrupt client levels or callbacks", () => {
  const a = quiet("a"),
    b = quiet("b");
  setLogLevel("warn");
  setUserLogHandler(() => {});
  const before = a.userLogHandler,
    sink = a.logHandler;
  for (const value of [-1, 6, 1.5, "toString", "DEBUG", NaN, null, undefined]) {
    assert.throws(() => setLogLevel(value), TypeError);
    assert.throws(() => a.setLogLevel(value), TypeError);
    assert.throws(() => {
      a.logLevel = value;
    }, TypeError);
  }
  assert.throws(() => {
    a.logLevel = "info";
  }, TypeError);
  assert.throws(() => {
    a.userLogHandler = 123;
  }, TypeError);
  assert.throws(() => {
    a.logHandler = null;
  }, TypeError);
  assert.throws(() => setUserLogHandler({}), TypeError);
  assert.throws(() => setUserLogHandler(() => {}, { level: "bad" }), TypeError);
  assert.equal(a.logHandler, sink);
  for (const l of [a, b]) {
    assert.equal(l.logLevel, 3);
    assert.equal(l.userLogHandler, before);
  }
  setUserLogHandler(null);
});
