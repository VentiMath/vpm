"use strict";
const { PassThrough } = require("node:stream");
const assert = require("node:assert/strict");
const { fixture } = require("./inquirer.cjs");
const { candidate } = require("./callers.cjs");

async function edit(confirm, erase) {
  const input = new PassThrough();
  const output = Object.assign(new PassThrough(), { columns: 80, isTTY: true });
  output.resume();
  try {
    const task = confirm(
      { message: "Save?" },
      { input, output, signal: AbortSignal.timeout(3000) },
    );
    input.write("y" + erase + "n\r");
    return await task;
  } finally {
    input.destroy();
    output.destroy();
  }
}
async function check() {
  for (const erase of ["\b", "\x7f"]) {
    const upstream = await edit(fixture("@inquirer/confirm").default, erase);
    const vpm = await edit(candidate("vinquirer-confirm").default, erase);
    // A runtime could fix the upstream behavior. Only require the corrected
    // answer, and report the original result for the runtime under test.
    console.log({
      terminal: process.env.TERM,
      byte: erase.charCodeAt(0),
      upstream,
      vpm,
    });
    assert.equal(vpm, false);
  }
}
check().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
