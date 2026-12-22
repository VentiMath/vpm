"use strict";
const a = require("node:assert/strict"),
  vm = require("node:vm"),
  fs = require("node:fs");
const { createRequire } = require("node:module"),
  { PassThrough, Writable } = require("node:stream");
const { compare, directory } = require("./terminal-caller.cjs");
const root = directory("vkleur"),
  v = require(root),
  flat = require(root + "/colors.cjs");
const modern = require("kleur"),
  colors = require("kleur/colors");
const select = require.resolve("prompts/lib/elements/select");
const oldKey = createRequire(select).resolve("kleur"),
  old = require(oldKey);
const styles = Object.keys(modern).filter((key) => key !== "enabled");
a.deepEqual(Object.keys(v).sort(), Object.keys(modern).sort());
let checks = 0;
for (const enabled of [false, true]) {
  v.enabled =
    modern.enabled =
    old.enabled =
    flat.$.enabled =
    colors.$.enabled =
      enabled;
  for (const name of styles) {
    for (const source of [
      "",
      "build",
      "π\n🧮",
      null,
      0,
      42,
      false,
      "\x1b[22mA\x1b[22mB",
      modern.red("error"),
      modern.bold("app"),
    ]) {
      for (const ref of [modern, old]) {
        a.equal(v[name](source), ref[name](source), name);
        checks++;
        for (const sub of styles) {
          a.equal(
            v[name]()[sub](source),
            ref[name]()[sub](source),
            name + "/" + sub,
          );
          checks++;
        }
      }
      a.equal(flat[name](source), colors[name](source));
      checks++;
    }
  }
}
const original = fs.readFileSync(require.resolve("kleur"), "utf8"),
  own = fs.readFileSync(root + "/styles.cjs", "utf8");
function evaluate(src, env, isTTY) {
  const ctx = { module: { exports: {} }, process: { env, stdout: { isTTY } } };
  vm.runInNewContext(src, ctx);
  return ctx.module.exports.enabled;
}
for (const tty of [true, false, undefined])
  for (const env of [
    {},
    { TERM: "dumb" },
    { NO_COLOR: "" },
    { NODE_DISABLE_COLORS: "1" },
    { FORCE_COLOR: "" },
    { FORCE_COLOR: "0" },
    { FORCE_COLOR: "1" },
    { FORCE_COLOR: "1", NO_COLOR: "1" },
    { TERM: "dumb", FORCE_COLOR: "1" },
  ])
    a.equal(evaluate(own, env, tty)(), !!evaluate(original, env, tty));
function prompt(api, enabled, width) {
  api.enabled = enabled;
  const inputs = new PassThrough(),
    writes = [];
  const output = new Writable({
    write(data, enc, done) {
      writes.push(String(data));
      done();
    },
  });
  output.columns = width;
  output.rows = 8;
  output.isTTY = inputs.isTTY = true;
  inputs.setRawMode = () => inputs;
  const prefix =
    require("node:path").dirname(require.resolve("prompts/lib/util/index")) +
    "/";
  for (const file of Object.keys(require.cache))
    if (file.startsWith(prefix)) delete require.cache[file];
  let calls = 0;
  require.cache[oldKey].exports = new Proxy(api, {
    get(obj, k) {
      if (typeof obj[k] === "function") calls++;
      return obj[k];
    },
  });
  delete require.cache[select];
  try {
    const Select = require(select);
    const prompt = new Select({
      stdin: inputs,
      stdout: output,
      message: "Select platform",
      choices: [
        { title: "ios", value: 1 },
        { title: "other", disabled: true, value: 2 },
        { title: "android", value: 3, description: "Android device" },
      ],
    });
    for (const name of ["down", "down", "return"])
      inputs.emit("keypress", undefined, { name });
    a.ok(prompt.closed);
    a.equal(prompt.value, 3);
    a.ok(calls > 0);
    return writes;
  } finally {
    inputs.destroy();
    output.destroy();
    require.cache[oldKey].exports = old;
  }
}
for (const enabled of [true, false])
  for (const width of [20, 80, 120])
    a.deepEqual(prompt(v, enabled, width), prompt(old, enabled, width));
compare({ color: v })
  .then(() =>
    console.log(
      checks,
      "style comparisons, 27 environment cases, six prompt transcripts and Capacitor checkWebDir passed",
    ),
  )
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
