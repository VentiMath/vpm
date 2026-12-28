"use strict";
const { PassThrough } = require("node:stream");
const path = require("node:path");
const assert = require("node:assert/strict");
const { candidate, rebind } = require("../fixture.cjs");
const tools = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules",
);
const own = candidate("vprompts"),
  reference = require(path.join(tools, "prompts"));
const cap = (file, overrides) =>
  rebind(path.join(tools, "@capacitor/cli/dist", file + ".js"), overrides);

async function drive(api, question, keys, options) {
  const stdin = new PassThrough();
  const stdout = new PassThrough();
  stdout.columns = 80;
  stdout.isTTY = true;
  stdout.resume();
  const result = api({ ...question, stdin, stdout }, options);
  const timeout = setTimeout(() => stdin.write("\x03"), 2000);
  try {
    setImmediate(() => stdin.write(keys));
    return await result;
  } finally {
    clearTimeout(timeout);
    stdin.destroy();
    stdout.destroy();
  }
}

async function callers(api) {
  const values = ["\x1b[B\r", "\x1b[A\r", "\r", "n", "\x1b[A\r"];
  // Only substitute the terminal streams. Keep Capacitor's question objects,
  // including the option values it hands back to the device runner.
  const route = (question, opts) => {
    const input = values.shift();
    assert.ok(input);
    return drive(api, Array.isArray(question) ? question[0] : question, input, {
      ...opts,
      onCancel() {
        throw new Error("unexpected cancellation");
      },
    });
  };
  route.prompt = route;
  const common = cap("common", { prompts: route });
  const targets = [
    { id: "phone", model: "Phone" },
    { name: "unavailable" },
    { id: "sim", name: "iPad", virtual: true, platform: "ios" },
  ];
  assert.equal(
    await common.promptForPlatform(["android", "iOS"], "Platform?"),
    "ios",
  );
  assert.equal(await common.promptForPlatformTarget(targets), targets[2]);
  assert.equal(
    await common.promptForPlatformTarget(targets.slice(0, 1)),
    targets[0],
  );
  const log = cap("log", {
    prompts: route,
    "@ionic/cli-framework-output": {
      ...require(path.join(tools, "@ionic/cli-framework-output")),
      createDefaultLogger: () => ({ log() {} }),
    },
  });
  const questions = [
    {
      type: "text",
      name: "id",
      message: "Package ID",
      initial: "com.example.app",
    },
    { type: "confirm", name: "create", message: "Join?", initial: false },
    {
      type: "select",
      name: "manager",
      message: "Choose",
      choices: ["npm", "yarn", "pnpm", "bun"].map((value) => ({
        title: value,
        value,
      })),
    },
  ];
  for (const [i, q] of questions.entries())
    assert.deepEqual(await log.logPrompt("Question", q), {
      [q.name]: ["com.example.app", false, "bun"][i],
    });
  assert.equal(values.length, 0);
}
async function main() {
  const text = { type: "text", message: "Name", name: "field", initial: "App" };
  const confirm = { ...text, type: "confirm", initial: true };
  const select = {
    ...text,
    type: "select",
    initial: 0,
    choices: ["iOS", "Android", "Web"].map((title, i) => ({ title, value: i })),
  };
  let count = 0;
  for (const [q, inputs] of [
    [text, ["\r", "\t Studio\r", "demo\r", "abd\x7fc\r", "ac\x1b[Db\r"]],
    [confirm, ["\r", "n", "Y", "N", "y"]],
    [select, ["\r", "\x1b[A\r", "\x1b[B\r", "\t\r", " "]],
  ]) {
    for (const input of inputs) {
      const a = await drive(reference, q, input),
        b = await drive(own, q, input);
      assert.deepEqual(b, a);
      count++;
    }
  }
  for (const api of [reference, own]) {
    let n = 0;
    assert.deepEqual(
      await drive(api, text, "\x03", {
        onCancel() {
          n++;
        },
      }),
      {},
    );
    assert.equal(n, 1);
    await callers(api);
  }
  const keys = "A🌏\x7f\r";
  const old = await drive(reference, text, keys);
  assert.equal(old.field.isWellFormed(), false);
  assert.equal((await drive(own, text, keys)).field, "A");
  console.log(
    count,
    "keyboard cases, Ctrl+C, Unicode backspace and Capacitor 8.2.0 device, platform and prompt callers passed.",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
