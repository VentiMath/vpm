"use strict";
// Exercise the Astryx-shaped questions without running an installer or writing a project.
const { createRequire } = require("node:module");
const { Writable, PassThrough } = require("node:stream");
const path = require("node:path"),
  assert = require("node:assert/strict");
const fixture = (name) =>
  process.env.VPM_LEAF_INSTALL
    ? createRequire(path.join(process.env.VPM_LEAF_INSTALL, "package.json"))(
        name,
      )
    : require("../../packages/" + name);
function terminal(columns = 68) {
  const chunks = [];
  const input = Object.assign(new PassThrough(), {
    isTTY: true,
    isRaw: false,
    setRawMode(value) {
      this.isRaw = value;
      return this;
    },
  });
  const output = Object.assign(
    new Writable({
      write(buf, enc, cb) {
        chunks.push(buf.toString());
        cb();
      },
    }),
    { isTTY: true, columns, rows: 18 },
  );
  return { input, output, chunks };
}
const choices = [
  { label: "Starter", value: "start", hint: "Blank project" },
  { label: "Docs", value: "docs", hint: "Reference" },
  { label: "Dashboard", value: "dash" },
];
const select = { options: choices, message: "Which template?" },
  confirm = {
    active: "Yes",
    inactive: "No",
    initialValue: false,
    message: "Overwrite files?",
  },
  text = { message: "Template path", placeholder: "src/components" };
const questions = [
  ["select", select, ["\r"], "start"],
  ["select", select, ["\x1b[B", "\r"], "docs"],
  ["select", { ...select, initialValue: "docs" }, ["\x1b[A", "\r"], "start"],
  ["select", select, ["k", "\r"], "dash"],
  ["select", select, ["j", "j", "j", "\r"], "start"],
  ["select", select, ["\x03"], null],
  ["confirm", confirm, ["\r"], false],
  ["confirm", { ...confirm, initialValue: true }, ["\r"], true],
  ["confirm", confirm, ["y"], true],
  ["confirm", { ...confirm, initialValue: true }, ["n"], false],
  ["confirm", confirm, ["\x1b[D", "\r"], true],
  ["confirm", confirm, ["\x03"], null],
  ["text", text, ["\r"], ""],
  ["text", { ...text, defaultValue: "theme" }, ["\r"], "theme"],
  ["text", { ...text, initialValue: "src/" }, ["u", "i", "\r"], "src/ui"],
  [
    "text",
    { ...text, validate: (v) => (v?.trim() ? undefined : "Required") },
    ["\r", "a", "\r"],
    "a",
  ],
  ["text", text, ["\x03"], null],
];
async function ask(api, core, [name, opts, keys, expected]) {
  const { input, output, chunks } = terminal(),
    ac = new AbortController(),
    frames = [];
  const config = {
    ...opts,
    input,
    output,
    signal: ac.signal,
    render() {
      frames.push([this.state, this.value ?? "", this.cursor]);
      return this.state + " " + this.value;
    },
  };
  const prompt = core
    ? new api[name[0].toUpperCase() + name.slice(1) + "Prompt"](config).prompt()
    : api[name](config);
  const wait = () => new Promise((r) => setImmediate(r));
  const timer = setTimeout(() => ac.abort(), 2000);
  try {
    await wait();
    for (const key of keys) {
      input.write(key);
      await wait();
    }
    const value = await prompt;
    assert.equal(ac.signal.aborted, false, name + " timed out");
    assert.deepEqual(
      api.isCancel(value) ? null : value,
      expected,
      name + " " + JSON.stringify(keys),
    );
    return { frames, chunks };
  } finally {
    clearTimeout(timer);
    input.destroy();
    output.end();
  }
}
module.exports = { fixture, terminal, questions, ask };
