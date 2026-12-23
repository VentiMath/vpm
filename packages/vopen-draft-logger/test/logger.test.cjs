"use strict";
const { test } = require("node:test");
const a = require("node:assert/strict"),
  { Logger } = require("vopen-draft-logger");
function configured(flag, level, run) {
  const prior = [process.env.DEBUG, process.env.LOG_LEVEL];
  function set(k, v) {
    if (v == null) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    set("DEBUG", flag);
    set("LOG_LEVEL", level);
    run(new Logger("fetch"));
  } finally {
    set("DEBUG", prior[0]);
    set("LOG_LEVEL", prior[1]);
  }
}
test("entry points share the same class", async () =>
  a.equal((await import("vopen-draft-logger")).Logger, Logger));
test("disabled and excluded messages do not evaluate payloads or timers", () => {
  let work = 0;
  const deferred = {
    toJSON() {
      work++;
      return 1;
    },
  };
  configured(undefined, undefined, (l) => {
    l.only(() => work++);
    l.info("get", deferred)("finish", deferred);
    for (const kind of ["debug", "warning", "error", "success"])
      l[kind]("request", deferred);
  });
  configured("fetch", "warning", (l) =>
    l.info("header", deferred)("done", deferred),
  );
  a.equal(work, 0);
});
test("prefix selection is scoped and independent of level", () => {
  let work = 0;
  configured("fetch:page", "error", (l) => {
    l.only(() => work++);
    l.extend("health").only(() => work++);
    l.extend("page")
      .extend("apply")
      .only(() => work++);
  });
  a.equal(work, 1);
});
test("only propagates caller errors when enabled", () => {
  configured("1", undefined, (l) =>
    a.throws(
      () =>
        l.only(() => {
          throw Error("caller");
        }),
      /caller/,
    ),
  );
});
