"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { PassThrough } = require("node:stream");
const ask = require("vprompts");
const field = {
  type: "text",
  name: "id",
  message: "Package ID",
  initial: "com.example.app",
};
function terminal(raw = false) {
  const stdout = {
    columns: 40,
    rows: 8,
    isTTY: true,
    write(s) {
      log.push(s);
    },
  };
  const stdin = new PassThrough(),
    log = [],
    changes = [];
  stdin.isTTY = true;
  stdin.isRaw = raw;
  stdin.setRawMode = (state) => {
    stdin.isRaw = state;
    changes.push(state);
  };
  return { stdin, stdout, log, changes };
}
function checkDone(t) {
  for (const key of ["data", "error", "end", "close"])
    assert.equal(t.stdin.listenerCount(key), 0, key);
  assert.ok(t.log.at(-1).includes("\x1b[?25h"));
}
test("CommonJS and named imports share injected answers, including false and objects", async () => {
  const mod = await import("vprompts");
  assert.equal(ask, mod.prompt);
  assert.equal(ask, mod.default);
  const target = { id: "42" };
  mod.inject([false, target]);
  const answers = await ask([
    { type: "confirm", name: "create", message: "?" },
    {
      type: "select",
      name: "target",
      message: "?",
      choices: [{ title: "test", value: target }],
    },
  ]);
  assert.equal(answers.create, false);
  assert.equal(answers.target, target);
});
test("pasted CRLF input keeps subsequent answers in order and keeps special names as data", async () => {
  const t = terminal();
  const result = ask(
    [
      field,
      { ...field, type: "confirm", initial: true, name: "__proto__" },
      { ...field, name: "webDir", initial: "www" },
    ].map((q) => ({ ...q, ...t })),
  );
  t.stdin.end("org.example.app\r\nnassets\r");
  assert.deepEqual(await result, {
    id: "org.example.app",
    ["__proto__"]: false,
    webDir: "assets",
  });
  assert.deepEqual(t.changes, [true, false]);
  checkDone(t);
});
test("text defaults, tab completion, delete, cursor edits and grapheme backspace", async () => {
  for (const [input, expected] of [
    ["\r", field.initial],
    ["\t.x\r", field.initial + ".x"],
    ["ac\x1b[Db\r", "abc"],
    ["abc\x1b[D\x1b[3~\r", "ab"],
    ["A🌏\x7f\r", "A"],
    ["Ae\u0301\x7f\r", "A"],
    ["A👩‍👧\x7f\r", "A"],
  ]) {
    const t = terminal(true);
    const p = ask({ ...field, ...t });
    const bytes = Buffer.from(input);
    t.stdin.write(bytes.subarray(0, 2));
    t.stdin.end(bytes.subarray(2));
    assert.equal((await p).id, expected);
    assert.deepEqual(t.changes, []);
    checkDone(t);
  }
});
test("select wraps across pages and retains the exact device object", async () => {
  const t = terminal();
  const choices = Array.from({ length: 20 }, (_, i) => ({
    value: { id: i },
    title: "Device " + i,
  }));
  const p = ask({
    ...t,
    type: "select",
    name: "device",
    message: "Target?",
    choices,
  });
  t.stdin.write("\x1b[");
  t.stdin.end("A\r");
  assert.equal((await p).device, choices[19].value);
  checkDone(t);
  assert.match(t.log.at(-1), /Device 19/);
});
test("onCancel runs after restoring raw mode, including on EOF", async () => {
  for (const seq of ["\x03", "\x04", ""]) {
    const t = terminal();
    let hit = false;
    const p = ask(
      { ...field, ...t },
      {
        onCancel(q, a) {
          assert.equal(t.stdin.isRaw, false);
          assert.deepEqual(a, {});
          hit = true;
        },
      },
    );
    t.stdin.end(seq);
    assert.deepEqual(await p, {});
    assert.equal(hit, true);
    checkDone(t);
  }
});
test("release listeners and raw mode on stream errors", async () => {
  const t = terminal();
  const p = ask({ ...field, ...t });
  t.stdin.destroy(new Error("lost terminal"));
  await assert.rejects(p, /lost terminal/);
  assert.deepEqual(t.changes, [true, false]);
  checkDone(t);
});
test("noninteractive capture prints no cursor controls and callbacks can stop a series", async () => {
  const t = terminal();
  t.stdout.isTTY = false;
  const p = ask(
    [
      { ...field, ...t },
      { ...field, ...t, name: "skip" },
    ],
    { onSubmit: () => true },
  );
  t.stdin.end("id\r");
  assert.deepEqual(await p, { id: "id" });
  assert.doesNotMatch(t.log.join(""), /\x1b\[\??\d+[AGhl]/);
});

test("bulk input is painted once at completion and separate edits still redraw", async () => {
  const t = terminal();
  const answer = ask({ ...field, ...t });
  t.stdin.write("org.example");
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(t.log.length, 2);
  assert.match(t.log[1], /org\.example/);
  t.stdin.end(".app\r");
  assert.equal((await answer).id, "org.example.app");
  assert.equal(t.log.length, 3);
  checkDone(t);
});
