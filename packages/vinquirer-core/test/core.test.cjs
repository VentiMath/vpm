"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { PassThrough } = require("node:stream");
const { getEventListeners } = require("node:events");
const core = require("vinquirer-core");
const {
  createPrompt,
  useState,
  useRef,
  useKeypress,
  useEffect,
  useMemo,
  isEnterKey,
} = core;
function terminal(cols = 40) {
  const input = new PassThrough();
  const output = Object.assign(new PassThrough(), {
    columns: cols,
    isTTY: true,
  });
  let text = "";
  output.on("data", (chunk) => (text += chunk));
  return { input, output, text: () => text };
}
const question = createPrompt((config, done) => {
  const [value, set] = useState("");
  useKeypress((k, rl) => {
    if (isEnterKey(k)) done(value);
    else set(rl.line);
  });
  return [config.label + value, config.help];
});
const ask = (t) => question({ label: "? " }, t);
test("CommonJS and ESM share hook contexts and exception classes", async () => {
  const api = await import("vinquirer-core");
  for (const name of Object.keys(core))
    assert.equal(api[name], core[name], name);
  assert.throws(() => useState(0), core.HookError);
});
test("two independent sessions interleave keys and preserve their own edits", async () => {
  const a = terminal(),
    b = terminal();
  const one = ask(a),
    two = ask(b);
  a.input.write("ab");
  b.input.write("123");
  a.input.write("\x7f");
  a.input.write("z\r");
  b.input.write("\r");
  assert.deepEqual(await Promise.all([one, two]), ["az", "123"]);
  assert.ok(!a.text().includes("123"));
  assert.ok(a.text().endsWith("\n\x1b[?25h"));
});
test("batched updates, effects and memoized values belong to one view", async () => {
  const history = [];
  const task = createPrompt((opts, done) => {
    const [n, set] = useState(() => 0);
    const id = useRef(0);
    id.current++;
    useEffect(() => {
      history.push("start" + n);
      return () => history.push("stop" + n);
    }, [n]);
    const label = useMemo(() => {
      history.push("memo");
      return "label";
    }, []);
    useKeypress(() => {
      set(n + 1);
      set(n + 2);
      if (n === 2) done(id.current);
    });
    return label + n;
  });
  const t = terminal(),
    p = task({}, t);
  t.input.write("xy");
  assert.equal(await p, 2);
  assert.deepEqual(history, [
    "memo",
    "start0",
    "stop0",
    "start2",
    "stop2",
    "start4",
    "stop4",
  ]);
});
test("aborted before setup means no stream or signal activity", async () => {
  const t = terminal(),
    controller = new AbortController();
  controller.abort("skipped");
  const keys = t.input.eventNames();
  await assert.rejects(ask({ ...t, signal: controller.signal }), {
    name: "AbortPromptError",
    cause: "skipped",
  });
  assert.deepEqual(t.input.eventNames(), keys);
  assert.equal(t.text(), "");
  assert.equal(t.output.writableEnded, false);
});
test("abort and cancel release the screen once and remove listeners", async () => {
  for (const method of ["abort", "cancel"]) {
    const t = terminal(),
      controller = new AbortController();
    const p = ask({ ...t, signal: controller.signal, clearPromptOnDone: true });
    if (method === "abort") controller.abort(123);
    p.cancel();
    controller.abort();
    p.cancel();
    await assert.rejects(
      p,
      method === "abort"
        ? { name: "AbortPromptError", cause: 123 }
        : core.CancelPromptError,
    );
    assert.equal(getEventListeners(controller.signal, "abort").length, 0);
    assert.equal(t.input.listenerCount("keypress"), 0);
    assert.equal(t.output.listenerCount("resize"), 0);
    assert.equal(t.text().split("\x1b[?25h").length, 2);
    assert.ok(t.text().endsWith("\x1b[2K\x1b[G\x1b[?25h"));
  }
});
test("EOF, Ctrl-C and closed input never accept a default", async () => {
  for (const action of ["EOF", "SIGINT", "closed"]) {
    const t = terminal();
    if (action === "closed") t.input.destroy();
    const p = ask(t);
    if (action === "EOF") t.input.end();
    if (action === "SIGINT") t.input.write("\x03\r");
    await assert.rejects(p, core.ExitPromptError);
    assert.equal(t.input.listenerCount("keypress"), 0);
  }
});
test("read, render, handler and cleanup errors reject while releasing the terminal", async () => {
  for (const when of [
    "read",
    "output",
    "view",
    "handler",
    "async",
    "cleanup",
  ]) {
    const t = terminal(),
      err = new Error(when);
    const p = createPrompt((config, done) => {
      if (when === "view") throw err;
      useEffect(
        () => () => {
          if (when === "cleanup") throw err;
        },
        [],
      );
      useKeypress(() => {
        if (when === "handler") throw err;
        if (when === "async") return Promise.reject(err);
        done(true);
      });
      return "test";
    })({}, t);
    const check = assert.rejects(p, (e) => e === err);
    if (when === "read") t.input.emit("error", err);
    else if (when === "output") t.output.emit("error", err);
    else if (when !== "view") t.input.write("x");
    await check;
    assert.equal(t.input.listenerCount("keypress"), 0);
    assert.equal(t.output.listenerCount("resize"), 0);
  }
});
test("a resized window redraws content and clears the old hint", async () => {
  const t = terminal(30);
  const p = question({ label: "Save the worker? ", help: "Y or N" }, t);
  t.output.columns = 8;
  t.output.emit("resize");
  assert.ok(t.text().includes("\x1b[1B\x1b[2K\x1b[1A\x1b[2K"));
  assert.ok(t.text().includes("Save the\n"));
  t.input.write("\r");
  assert.equal(await p, "");
});
test("theme changes stay local, including nested overrides", () => {
  const first = core.makeTheme(
    { style: { answer: (x) => x + "!" } },
    { prefix: { done: "ok" } },
  );
  assert.equal(first.style.answer("y"), "y!");
  assert.equal(first.prefix.done, "ok");
  first.spinner.frames[0] = "bad";
  const second = core.makeTheme();
  assert.notEqual(second.spinner.frames[0], "bad");
  assert.equal(first.prefix.idle, second.prefix.idle);
  assert.equal(core.Separator.isSeparator(new core.Separator()), true);
});
