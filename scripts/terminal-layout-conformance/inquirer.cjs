"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { createRequire } = require("node:module");
const { PassThrough } = require("node:stream");
const { load } = require("./callers.cjs");
const fixture = createRequire(path.join(__dirname, "prompts/package.json"));
const core = fixture.resolve("@inquirer/core");
const lib = (name) => path.resolve(path.dirname(core), "lib", name + ".js");
const entry = fixture.resolve("@inquirer/confirm");
const original = fixture("@inquirer/confirm").default;

// Re-link only the path between the confirm export and the chosen helpers.
// Keep the hook scheduler and the rest of the caller's dependencies shared.
function patched(overrides) {
  const utils = load(lib("utils"), overrides);
  const screen = load(lib("screen-manager"), {
    ...overrides,
    "./utils.js": utils,
  });
  const prompt = load(lib("create-prompt"), {
    ...overrides,
    "./screen-manager.js": screen,
  });
  const deps = { "./lib/create-prompt.js": prompt };
  if (overrides["@inquirer/figures"] || overrides["yoctocolors-cjs"]) {
    // Theme captures the done glyph at module initialization. Both the
    // prompt and usePrefix must resolve the same theme.
    const theme = load(lib("theme"), overrides);
    const make = load(lib("make-theme"), { "./theme.js": theme });
    deps["./lib/make-theme.js"] = make;
    deps["./lib/use-prefix.js"] = load(lib("use-prefix"), {
      "./make-theme.js": make,
    });
  }
  const api = load(core, deps);
  return load(entry, { "@inquirer/core": api }).default;
}

async function capture(confirm, columns, inputText, clear, config, expected) {
  const input = new PassThrough(),
    output = new PassThrough(),
    controller = new AbortController();
  Object.assign(output, { columns, rows: 25, isTTY: true });
  const data = [];
  output.on("data", (chunk) => data.push(chunk));
  const ask = confirm(config, {
    input,
    output,
    clearPromptOnDone: clear,
    signal: controller.signal,
  });
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    await new Promise((resolve) => setImmediate(resolve));
    if (inputText === null) controller.abort();
    else input.write(inputText + "\r");
    const answer = await ask.catch((error) => {
      if (inputText !== null || error.name !== "AbortPromptError") throw error;
      return "aborted";
    });
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(
      answer,
      expected ??
        (inputText === null
          ? "aborted"
          : inputText === "y" ||
            (inputText === "" && config.default !== false)),
    );
    const text = Buffer.concat(data).toString();
    assert.ok(text.length);
    return { answer, text, ended: output.writableEnded };
  } finally {
    clearTimeout(timeout);
    input.destroy();
    output.destroy();
  }
}
async function confirmations(
  overrides,
  { baseline, observe, alternate = patched(overrides) } = {},
) {
  const reference = baseline ? patched(baseline) : original;
  let count = 0;
  for (const config of [
    {
      message: 'Do you wish to save "public" as the worker directory?',
      theme: { prefix: "\x1b[93m?\x1b[39m" },
    },
    { message: "Save the worker directory?", default: false },
  ])
    for (const width of [12, 24, 45, 80, undefined]) {
      for (const inputText of ["y", "n", "", null]) {
        for (const clear of [true, false]) {
          const control = await capture(
            reference,
            width,
            inputText,
            clear,
            config,
          );
          const actual = await capture(
            alternate,
            width,
            inputText,
            clear,
            config,
          );
          assert.deepEqual(actual, control);
          observe?.(actual, config);
          count++;
        }
      }
    }
  return count;
}
module.exports = { fixture, lib, confirmations, patched, capture };
