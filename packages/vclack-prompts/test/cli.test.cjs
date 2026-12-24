"use strict";
const { test } = require("node:test"),
  a = require("node:assert/strict"),
  { PassThrough } = require("node:stream");
const p = require("vclack-prompts");
function setup() {
  const input = new PassThrough(),
    output = Object.assign(new PassThrough(), {
      isTTY: true,
      columns: 54,
      rows: 18,
    });
  let printed = "";
  output.on("data", (x) => (printed += x));
  return { input, output, message: "Template", read: () => printed };
}
test("template menu preserves attached values and only highlights the selected hint", async () => {
  const t = setup(),
    obj = { name: "Docs" };
  const q = p.select({
    ...t,
    options: [
      { value: null, label: "Skip", hint: "None" },
      { value: obj, label: "Docs", hint: "Start here" },
    ],
  });
  a.match(t.read(), /● Skip \(None\)/);
  a.doesNotMatch(t.read(), /Start here/);
  t.input.write("\x1b[B");
  a.match(t.read(), /● Docs \(Start here\)/);
  t.input.write("\r");
  a.equal(await q, obj);
  a.match(t.read(), /◇  Template\n│  Docs/);
});
test("menu follows the cursor as the window shrinks", async () => {
  const t = setup();
  const options = Array.from({ length: 30 }, (_, value) => ({
    value,
    label: "Option " + value,
  }));
  const q = p.select({ ...t, options, initialValue: 27 });
  t.output.rows = 8;
  t.output.emit("resize");
  t.input.write("j");
  const latest = t.read().split("\x1b[J").at(-1);
  a.match(latest, /● Option 28/);
  a.doesNotMatch(latest, /Option 23/);
  t.input.write("\r");
  a.equal(await q, 28);
});
test("Enter respects the default, and a refused overwrite never becomes a yes", async () => {
  for (const [opts, key, value] of [
    [{}, "\r", true],
    [{ initialValue: false }, "\r", false],
    [{}, "n", false],
    [{ initialValue: false }, "Y", true],
  ]) {
    const t = setup();
    const q = p.confirm({ ...t, ...opts });
    t.input.write(key);
    a.equal(await q, value);
  }
});
test("empty paths show the validation error, then accept edits", async () => {
  const t = setup();
  const q = p.text({
    ...t,
    placeholder: "src/pages",
    validate: (v) => (v.trim() ? undefined : "Path required"),
  });
  t.input.write("\r");
  a.match(t.read(), /▲  Template\n│  src\/pages\n└  Path required/);
  t.input.write("src/pahe\x7f\x7fge\r");
  a.equal(await q, "src/page");
});
test("interrupted input stays distinct from an empty answer across module formats", async () => {
  const { text } = await import("vclack-prompts");
  const t = setup();
  const q = text({ ...t, defaultValue: "example" });
  t.input.write("\x03");
  a.ok(p.isCancel(await q));
  a.match(t.read(), /■  Template/);
});
test("notes preserve indentation and align the right border with wide glyphs", () => {
  const t = setup();
  p.note("🌊\n  home", "Next", t);
  a.ok(t.read().includes("│  🌊      │\n│    home  │"));
  p.log.warning("one\ntwo", t);
  a.ok(t.read().includes("▲  one\n│  two"));
});
test("a spinner can abort once, restore the cursor and leave piped output clean", () => {
  const t = setup(),
    ac = new AbortController();
  let calls = 0;
  const s = p.spinner({
    ...t,
    signal: ac.signal,
    onCancel() {
      calls++;
    },
  });
  s.start("Saving");
  s.message("Writing");
  ac.abort();
  s.stop("Done");
  a.equal(calls, 1);
  a.equal(s.isCancelled, true);
  a.ok(t.read().endsWith("■  Canceled\n\x1b[?25h"));
  a.doesNotMatch(t.read(), /Done/);
  const pipe = setup();
  pipe.output.isTTY = false;
  const quiet = p.spinner(pipe);
  quiet.start();
  quiet.stop("Saved");
  a.equal(pipe.read(), "│\n◇  Saved\n");
});
test("progress frames clear on completion and a stopped timer cannot repaint the result", async () => {
  const t = setup();
  const s = p.spinner({ ...t, delay: 1, frames: ["*"] });
  const seen = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("missing frame")), 1500);
    t.output.on("data", (chunk) => {
      if (chunk.toString().includes("*  Writing")) {
        clearTimeout(timeout);
        resolve();
      }
    });
  });
  s.start("Start");
  s.message("Writing");
  try {
    await seen;
  } finally {
    s.stop("Ready");
  }
  const saved = t.read();
  a.ok(saved.endsWith("◇  Ready\n\x1b[?25h"));
  await new Promise((r) => setTimeout(r, 10));
  a.equal(t.read(), saved);
});
