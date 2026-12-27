"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { PassThrough } = require("node:stream");
const { setImmediate: drain } = require("node:timers/promises");
const confirm = require("vinquirer-confirm").default;

function open(options = {}, context = {}) {
  const input = new PassThrough();
  const output = Object.assign(new PassThrough(), { columns: 80, isTTY: true });
  let text = "";
  output.on("data", (chunk) => (text += chunk.toString()));
  const task = confirm(
    {
      message: 'Do you wish to save "public" as the worker directory?',
      ...options,
    },
    { input, output, ...context },
  );
  return {
    input,
    output,
    task,
    text: () => text,
    submit(keys) {
      input.write(keys + "\r");
      return task;
    },
  };
}
test("the CLI's require().default and the ESM default agree", async () => {
  const mod = await import("vinquirer-confirm");
  assert.equal(mod.default, confirm);
  assert.equal(typeof mod.default, "function");
});
test("first character and configured fallback decide the answer", async () => {
  for (const config of [{}, { default: true }, { default: false }]) {
    const fallback = config.default ?? true;
    for (const [keys, want] of [
      ["", fallback],
      [" ", fallback],
      ["1", fallback],
      [" n", fallback],
      ["N", false],
      ["nope", false],
      ["Y", true],
      ["Yes", true],
      ["yesterday", true],
      ["\t", !fallback],
      ["n\t", true],
      ["Y\t", false],
      ["\t\t", fallback],
    ]) {
      const t = open(config);
      assert.equal(await t.submit(keys), want, JSON.stringify(keys));
      assert.ok(t.text().includes(fallback ? "Y/n" : "y/N"));
      assert.ok(t.text().includes(want ? "Yes" : "No"));
    }
  }
});
test("Backspace can reverse the decision before it is saved", async () => {
  for (const erase of ["\x7f", "\b"]) {
    assert.equal(await open().submit("y" + erase + "n"), false);
    assert.equal(
      await open({ default: false }).submit("n" + erase + "Y"),
      true,
    );
  }
});
test("Tab updates the editable buffer before Backspace", async () => {
  const t = open({ default: false });
  assert.equal(await t.submit("\t\x7f\x7f\x7fn"), false);
  assert.match(t.text(), /Yes/);
});
test("the prefix survives completion and the transformer runs once on the final boolean", async () => {
  const calls = [];
  const t = open({
    theme: { prefix: "S", style: { answer: (s) => "<" + s + ">" } },
    transformer(value) {
      calls.push(value);
      return value ? "add" : "skip";
    },
  });
  t.input.write("no");
  assert.deepEqual(calls, []);
  assert.equal(await t.submit(""), false);
  assert.deepEqual(calls, [false]);
  assert.match(t.text(), /S .*<skip>/);
});
test("abandoning the question never saves a default or formats a reply", async () => {
  for (const [action, name] of [
    ["cancel", "CancelPromptError"],
    ["abort", "AbortPromptError"],
    ["interrupt", "ExitPromptError"],
    ["close", "ExitPromptError"],
  ]) {
    let replies = 0;
    const controller = new AbortController();
    const t = open(
      {
        transformer() {
          replies++;
          return "saved";
        },
      },
      { signal: controller.signal },
    );
    const rejection = assert.rejects(t.task, { name });
    if (action === "cancel") t.task.cancel();
    if (action === "abort") controller.abort();
    if (action === "interrupt") t.input.write("\x03\r");
    if (action === "close") t.input.end();
    await rejection;
    await drain();
    assert.equal(replies, 0);
    assert.equal(t.input.listenerCount("keypress"), 0);
    assert.equal(t.output.listenerCount("resize"), 0);
    assert.ok(!t.text().includes("saved"));
  }
});
test("a failed answer formatter rejects and releases the prompt", async () => {
  const error = new Error("format");
  const t = open({
    transformer() {
      throw error;
    },
  });
  await assert.rejects(t.submit("Y"), (err) => err === error);
  assert.equal(t.input.listenerCount("keypress"), 0);
  assert.ok(t.text().endsWith("\x1b[?25h"));
});
test("split input, two concurrent questions and trailing input keep their own results", async () => {
  const a = open(),
    b = open({ default: false });
  a.input.write("n");
  b.input.write("y");
  a.input.write("o\rY\r");
  b.input.write("es\r");
  assert.deepEqual(await Promise.all([a.task, b.task]), [false, true]);
});
