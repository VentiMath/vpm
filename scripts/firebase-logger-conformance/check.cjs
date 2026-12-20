"use strict";
const assert = require("node:assert/strict");
const vpm = require(
  process.env.VLOGGER_ENTRY || "../../packages/vfirebase-logger",
);
const levels = ["debug", "verbose", "info", "warn", "error", "silent"];
const methods = ["debug", "log", "info", "warn", "error"];

function trace(api) {
  const events = [];
  const l = new api.Logger("unit");
  const original = globalThis.console;
  try {
    const capture = {};
    for (const channel of methods) {
      capture[channel] = (prefix, ...args) => {
        assert.match(
          prefix,
          /^\[\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z\]  unit:$/,
        );
        events.push([channel, ...args]);
      };
    }
    globalThis.console = capture;
    for (const threshold of [undefined, ...levels]) {
      api.setUserLogHandler(
        ({ level, type, message, args }) =>
          events.push([level, type, message, args]),
        threshold ? { level: threshold } : undefined,
      );
      for (const [i, level] of levels.entries()) {
        if (i % 2) api.setLogLevel(level);
        else l.setLogLevel(i);
        assert.equal(l.logLevel, i);
        for (const method of methods) {
          events.push([threshold, level, method]);
          l[method]("query", 0, false, {}, [1, "ok"], undefined, null, "");
        }
      }
    }
    const after = new api.Logger("later");
    events.push([after.logLevel, after.userLogHandler === null]);
    l.logHandler = function (logger, level, ...args) {
      events.push([logger === l, this === l, level, args]);
    };
    l.userLogHandler = function (logger, level, ...args) {
      events.push(["custom", logger === l, this === l, level, args]);
    };
    for (const method of methods) l[method](method);
    api.setLogLevel(api.LogLevel.VERBOSE);
    api.setUserLogHandler(({ message }) => events.push(message));
    l.logHandler = () => {};
    const circular = {};
    circular.me = circular;
    l.warn(
      "message",
      new Error("test"),
      1n,
      Symbol(),
      circular,
      () => 0,
      NaN,
      Infinity,
      /expression/,
    );
    api.setUserLogHandler(null);
    events.push([
      l.userLogHandler,
      after.userLogHandler,
      l.logLevel,
      after.logLevel,
    ]);
    l.info("last");
  } finally {
    globalThis.console = original;
    api.setUserLogHandler(null);
  }
  return events;
}
const output = trace(vpm);
for (const name of ["@firebase/logger", "logger-current"]) {
  const reference = require(name);
  assert.deepEqual({ ...vpm.LogLevel }, { ...reference.LogLevel });
  assert.deepEqual(output, trace(reference));
}
console.log(
  "210 logging and callback combinations plus handler replacement and formatting match @firebase/logger 0.5.0 and 0.5.2",
);
