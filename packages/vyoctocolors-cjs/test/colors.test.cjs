"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const colors = require("vyoctocolors-cjs");
function check(mode, code) {
  const env = { ...process.env, FORCE_COLOR: mode };
  delete env.NO_COLOR;
  delete env.NODE_DISABLE_COLORS;
  execFileSync(
    process.execPath,
    [
      "-e",
      `const assert=require("node:assert/strict"); const c=require(${JSON.stringify(require.resolve("vyoctocolors-cjs"))});\n` +
        code,
    ],
    { env, stdio: "pipe" },
  );
}
test("CommonJS, default and named imports expose the same palette", async () => {
  const esm = await import("vyoctocolors-cjs");
  assert.equal(Object.keys(colors).length, 41);
  assert.equal(esm.default, colors);
  for (const [key, f] of Object.entries(colors)) assert.equal(f, esm[key], key);
});
test("disabled output leaves text and existing escapes alone", () =>
  check(
    "0",
    String.raw`
 for(const fmt of Object.values(c))for(const message of ["", "?", "✔\x1b[0m", "a\r\nb"])assert.equal(fmt(message),message);
`,
  ));
test("bold and dim restore the outer intensity after a shared reset", () =>
  check(
    "1",
    String.raw`
 assert.equal(c.dim(c.bold("Yes")+"?"), "\x1b[2m\x1b[1mYes\x1b[22m\x1b[2m?\x1b[22m");
 assert.equal(c.bold("\x1b[22m?"),"\x1b[1m\x1b[22m\x1b[1m?\x1b[22m");
`,
  ));
test("nested colors restore matching channels without disturbing other attributes", () =>
  check(
    "1",
    String.raw`
 assert.equal(c.red(c.blue("ok")+"!"), "\x1b[31m\x1b[34mok\x1b[31m!\x1b[39m");
 assert.equal(c.bgGray(c.bgRedBright("⚡")+"done"),"\x1b[100m\x1b[101m⚡\x1b[100mdone\x1b[49m");
 assert.equal(c.green("a\x1b[49m\n"),"\x1b[32ma\x1b[49m\n\x1b[39m");
 assert.equal(c.overline(""),"\x1b[53m\x1b[55m");
`,
  ));
test("many nested closes do not require recursive formatting", () =>
  check(
    "1",
    String.raw`
 const inner="\x1b[39m?".repeat(40_000);
 assert.equal(c.cyan(inner),"\x1b[36m"+"\x1b[36m?".repeat(40_000)+"\x1b[39m");
`,
  ));
