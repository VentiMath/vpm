"use strict";
const assert = require("node:assert/strict");
const { fixture, lib, confirmations } = require("./inquirer.cjs");
const { candidate, load } = require("./callers.cjs");
const ansi = candidate("vinquirer-ansi");
const reference = fixture("@inquirer/ansi");

function compareCommands() {
  let count = 0;
  const compare = (name, ...args) => {
    assert.equal(ansi[name](...args), reference[name](...args));
    count++;
  };
  for (const key of ["cursorHide", "cursorShow", "cursorLeft"])
    assert.equal(ansi[key], reference[key]);
  for (const name of ["cursorUp", "cursorDown"]) compare(name);
  for (let i = -2; i <= 512; i++) {
    for (const name of ["cursorUp", "cursorDown", "eraseLines"])
      compare(name, i);
    if (i >= 0)
      for (const y of [undefined, 0, 1, 32, 99, 512]) compare("cursorTo", i, y);
  }
  return count;
}

// Re-render a prompt with a changing hint, resize, then shift the cursor
// within the same prompt. Inquirer obtains columns from its hook context,
// so supply only that dimension here. Full confirms exercise the real hooks.
function frames(api, initialWidth, clearContent) {
  let width = initialWidth;
  const utils = { ...fixture(lib("utils")), readlineWidth: () => width };
  const Screen = load(lib("screen-manager"), {
    "./utils.js": utils,
    "@inquirer/ansi": api,
  }).default;
  let cols = 0;
  const out = [];
  const screen = new Screen({
    getCursorPos: () => ({ cols, rows: 0 }),
    setPrompt() {},
    line: "",
    output: {
      mute() {},
      unmute() {},
      write(data) {
        out.push(data);
      },
    },
    close() {
      out.push("closed");
    },
  });
  screen.render("Save this worker directory?", "Choose a folder\nPress Enter");
  cols = 1;
  screen.checkCursorPos();
  screen.checkCursorPos();
  width = width === 80 ? 12 : 80;
  cols = 4;
  screen.render("Save this worker directory? Yes");
  screen.done({ clearContent });
  return out;
}
async function main() {
  const commands = compareCommands();
  let redraws = 0;
  for (const width of [4, 8, 12, 16, 27, 40, 52, 80, 132]) {
    for (const clear of [true, false]) {
      assert.deepEqual(
        frames(ansi, width, clear),
        frames(reference, width, clear),
      );
      redraws++;
    }
  }
  const calls = { cursorTo: 0, cursorDown: 0, eraseLines: 0 };
  const tracked = { ...ansi };
  for (const k of Object.keys(calls))
    tracked[k] = (...args) => {
      calls[k]++;
      return ansi[k](...args);
    };
  const prompts = await confirmations({ "@inquirer/ansi": tracked });
  for (const n of Object.values(calls)) assert.ok(n >= prompts);
  console.log({ commands, redraws, prompts, calls });
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
