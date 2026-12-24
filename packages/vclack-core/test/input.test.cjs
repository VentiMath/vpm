"use strict";
const { test } = require("node:test"),
  a = require("node:assert/strict"),
  { PassThrough } = require("node:stream"),
  c = require("vclack-core");
function terminal(raw = false) {
  const input = Object.assign(new PassThrough(), {
    isTTY: true,
    isRaw: raw,
    setRawMode(raw) {
      this.isRaw = raw;
    },
  });
  const output = new PassThrough();
  let screen = "";
  output.on("data", (buf) => (screen += buf));
  return {
    input,
    output,
    render() {
      return this.state + "\n" + this.value;
    },
    check() {
      a.equal(input.isRaw, raw);
      for (const k of ["data", "error", "close", "end", "keypress"])
        a.equal(input.listenerCount(k), 0, k);
      a.equal(output.listenerCount("resize"), 0);
      a.ok(screen.endsWith("\x1b[?25h"));
    },
    read: () => screen,
  };
}
test("disabled choices cannot be submitted or trap navigation", async () => {
  const t = terminal();
  const options = [
    { value: "off", disabled: true },
    { value: 0 },
    { value: 2 },
  ];
  const q = new c.SelectPrompt({ ...t, options, initialValue: 0 });
  const p = q.prompt();
  t.input.write("k\r");
  a.equal(await p, 2);
  t.check();
  a.throws(
    () => new c.SelectPrompt({ ...t, options: options.slice(0, 1) }),
    RangeError,
  );
});
test("raw input stays raw, a negative confirmation remains false", async () => {
  const t = terminal(true);
  for (const key of ["n", "\r", "y", "\x1b[D\r"]) {
    const p = new c.ConfirmPrompt({ ...t, initialValue: false }).prompt();
    t.input.write(key);
    a.equal(await p, key === "y" || key.length > 1);
    t.check();
  }
});
test("validation recovers and initial paths can be edited in the middle", async () => {
  const t = terminal(),
    q = new c.TextPrompt({
      ...t,
      validate: (v) => (v?.trim() ? undefined : "Required"),
    });
  let errors = 0,
    closed = 0;
  q.once("error", () => errors++);
  q.on("finalize", () => closed++);
  const p = q.prompt();
  t.input.write("\r");
  a.equal(q.error, "Required");
  t.input.write("a/c\x1b[Db\r");
  a.equal(await p, "a/bc");
  a.equal(errors, 1);
  a.equal(closed, 1);
  t.check();
});
test("backspace and delete edit entire graphemes without adding control characters", async () => {
  for (const glyph of ["e\u0301", "🇺🇸", "👩🏿‍🔬", "한"]) {
    const t = terminal();
    const p = new c.TextPrompt({ ...t, initialValue: "src/" + glyph }).prompt();
    t.input.write("\x7f" + glyph + "\x1b[D\x1b[3~file\r");
    a.equal(await p, "src/file");
    t.check();
  }
});
test("abort, Ctrl+C and end of input cancel once and remove observers", async () => {
  for (const how of ["abort", "key", "end"]) {
    const t = terminal(),
      ac = new AbortController();
    const q = new c.TextPrompt({ ...t, signal: ac.signal });
    let closed = 0;
    q.on("finalize", () => closed++);
    const p = q.prompt();
    if (how === "abort") ac.abort();
    else if (how === "key") t.input.write("\x03");
    else t.input.end();
    a.ok(c.isCancel(await p));
    ac.abort();
    a.equal(closed, 1);
    a.equal(c.isCancel(Symbol("clack:cancel")), false);
    t.check();
  }
});
test("an already aborted question leaves the stream alone", async () => {
  const t = terminal();
  a.ok(
    c.isCancel(
      await new c.TextPrompt({ ...t, signal: AbortSignal.abort() }).prompt(),
    ),
  );
  a.equal(t.read(), "");
  a.equal(t.input.isRaw, false);
});
test("exceptions restore input on render, validation and input failures", async () => {
  for (const kind of ["render", "validate", "stream"]) {
    const t = terminal(),
      fail = () => {
        throw Error("failed");
      };
    const q = new c.TextPrompt({ ...t, [kind]: fail });
    const p = q.prompt();
    if (kind === "stream") t.input.emit("error", new Error("failed"));
    else if (kind === "validate") t.input.write("\r");
    await a.rejects(p, /failed/);
    t.check();
  }
});
test("resize redraws the prompt and validation supports a synchronous schema", async () => {
  const t = terminal(),
    opts = { ...t, defaultValue: "src" };
  const p = new c.TextPrompt(opts).prompt();
  t.output.emit("resize");
  t.input.write("\r");
  a.equal(await p, "src");
  a.match(t.read(), /initial[\s\S]+initial/);
  t.check();
  a.equal(
    c.runValidation(
      { "~standard": { validate: () => ({ issues: [{ message: "Empty" }] }) } },
      "",
    ),
    "Empty",
  );
});
test("named entry points share settings and cancellation identity", async () => {
  const api = await import("vclack-core");
  a.equal(api.isCancel, c.isCancel);
  a.equal(api.settings, c.settings);
  a.equal(
    c.wrapTextWithPrefix({ columns: 6 }, "abcdef", "| ", "< ", "> "),
    "< abcd\n> ef",
  );
});
