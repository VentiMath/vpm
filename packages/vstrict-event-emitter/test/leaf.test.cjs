const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vstrict-event-emitter");
test("empty name and original once listener cleanup are local", () => {
  const em = new v.Emitter(),
    fn = () => {};
  em.on("", fn).on("request", fn).removeAllListeners("");
  a.equal(em.listenerCount("request"), 1);
  em.once("load", fn).off("load", fn);
  a.equal(em.emit("load"), false);
});
test("stable dispatch even with edits and reentry", () => {
  const e = new v.Emitter(),
    log = [];
  function last() {
    log.push("end");
  }
  e.once("x", () => {
    log.push("start");
    e.off("x", last);
    e.emit("x");
  });
  e.on("x", last);
  e.emit("x");
  a.deepEqual(log, ["start", "end"]);
  a.equal(e.listenerCount("x"), 0);
});
test("once handler cannot be called twice via a snapshot", () => {
  let calls = 0;
  const e = new v.Emitter();
  e.once("x", () => calls++);
  const run = e.rawListeners("x")[0];
  run();
  run();
  a.equal(calls, 1);
});
