"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const api = require("vionic-cli-framework-output");
const ESC = "\x1b[2K\x1b[G";
function target(tty = false, columns = 80) {
  const records = [];
  const stream = {
    columns,
    write(msg) {
      records.push(msg);
      return false;
    },
  };
  const output = new (tty ? api.TTYOutputStrategy : api.StreamOutputStrategy)({
    stream,
  });
  const log = api.createDefaultLogger({
    output,
    formatterOptions: {
      titleize: false,
      tags: new Map([
        [20, "[info]"],
        [30, "\x1b[33m[warn]\x1b[39m"],
        [40, "[error]"],
      ]),
    },
  });
  return { records, stream, output, log };
}
test("CJS and ESM share helpers, constructors and levels", async () => {
  const m = await import("vionic-cli-framework-output");
  assert.equal(m.default, api);
  assert.equal(m.StreamOutputStrategy, api.StreamOutputStrategy);
  assert.equal(m.stringWidth("一a"), 3);
  assert.deepEqual(m.LOGGER_LEVELS, {
    DEBUG: 10,
    INFO: 20,
    WARN: 30,
    ERROR: 40,
  });
});
test("level filtering leaves untagged messages and raw prompts intact", () => {
  const { records, output, log } = target();
  log.debug("hidden");
  log.info("step");
  log.warn("a\nb");
  log.level = 40;
  log.warn("hidden");
  log.error("fail");
  log.msg("success\n");
  log.log({ logger: log, msg: "  raw\n  text ", format: false });
  assert.equal(output.write("direct"), false);
  assert.deepEqual(records, [
    "[info] step\n",
    "\x1b[33m[warn]\x1b[39m a\n       b\n",
    "[error] fail\n",
    "success\n",
    "  raw\n  text \n",
    "direct",
  ]);
});
test("stream tasks log once per result without terminal escapes", () => {
  const { output, records } = target();
  const c = output.createTaskChain();
  const a = c.next("copy");
  a.tick();
  assert.deepEqual(records, []);
  const b = c.next("build");
  assert.equal(a.running, false);
  c.fail();
  c.fail();
  b.tick();
  assert.equal(b.running, false);
  assert.equal(records.length, 2);
  assert.match(records[0], /^✔ copy in [0-9.]+(μs|ms|s)\n$/);
  assert.equal(records[1], "✖ build - failed!\n");
});
test("task result precedes status and chain completion", () => {
  const { output } = target();
  const c = output.createTaskChain();
  const events = [];
  c.on("next", (t) => events.push(t.msg));
  const task = c.next("compile");
  task.on("clear", () => events.push("clear"));
  task.on("end", (res) => {
    assert.equal(res.success, true);
    assert.equal(res.elapsedTime.length, 2);
    events.push("done");
  });
  task.on("success", () => events.push("success"));
  c.on("end", (t) => events.push(t.msg));
  c.end();
  assert.deepEqual(events, ["compile", "clear", "done", "success", "compile"]);
});
test("a warning during interactive progress survives subsequent redraws", () => {
  const { output, records, log } = target(true, 12);
  const chain = output.createTaskChain();
  const t = chain.next("一二三四五六");
  t.tick();
  log.warn("warning");
  assert.match(records[0], /一二三四五六/);
  assert.equal(records[1], "\x1b[2K\x1b[1A" + ESC);
  assert.equal(api.stripAnsi(records[2]), "[warn] warning\n");
  t.msg = "x";
  t.progress(3, 4);
  chain.fail();
  assert.ok(records.some((v) => v.includes("75.00%")));
  assert.equal(records.at(-1), "✖ x - failed!\n");
});
test("TTY timers stop on both success and failure", async () => {
  const { output, records } = target(true);
  for (const ending of ["end", "fail"]) {
    const chain = output.createTaskChain();
    const task = chain.next("run");
    task.tick();
    chain[ending]();
    assert.equal(task.running, false);
    const n = records.length;
    await new Promise((r) => setTimeout(r, 70));
    assert.equal(records.length, n);
    assert.equal(task.listenerCount("tick"), 0);
  }
});

test("wrapped progress and warnings stay on their selected stream", () => {
  const { output, records } = target(true);
  const other = target(false);
  const chain = output.createTaskChain();
  const t = chain.next("one\ntwo");
  t.tick();
  output.write("warning\n");
  assert.equal(records[1], "\x1b[2K\x1b[1A" + ESC);
  assert.equal(records[2], "warning\n");
  chain.end();
  assert.equal(other.records.length, 0);
});
