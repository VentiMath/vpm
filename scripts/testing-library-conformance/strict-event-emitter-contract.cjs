"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("strict-event-emitter"),
  v = require(directory("vstrict-event-emitter"));
function scenario({ Emitter }) {
  const e = new Emitter(),
    publicEvents = new Emitter(),
    log = [];
  e.setMaxListeners(0);
  publicEvents.on("request:start", (id) => log.push(id));
  const f = (id) => publicEvents.emit("request:start", id);
  for (let i = 0; i < 200; i++) {
    e.addListener("start", f).prependListener("start", (id) =>
      log.push("first" + id),
    );
    e.once("start", (id) => log.push("once" + id));
    log.push(
      e.emit("start", i),
      e.listenerCount("start"),
      e.emit("start", i + 1),
    );
    e.removeListener("start", f);
    e.removeAllListeners("start");
    log.push(e.emit("start", 0));
  }
  e.removeAllListeners();
  publicEvents.removeAllListeners();
  return log;
}
a.deepEqual(scenario(v), scenario(ref));
const expected = new ref.Emitter(),
  fn = () => {};
expected.on("keep", fn).on("", fn).removeAllListeners("");
a.equal(expected.listenerCount("keep"), 0);
