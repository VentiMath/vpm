"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { candidate, rebind } = require("../fixture.cjs");
const tools = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules",
);
const own = candidate("vionic-cli-framework-output");
const original = require(path.join(tools, "@ionic/cli-framework-output"));
const cap = (file, deps) =>
  rebind(path.join(tools, "@capacitor/cli/dist", file + ".js"), deps);
function normalize(text) {
  return text.replace(/ in \d+\.\d+(?:μs|ms|s)\n/g, " in <time>\n");
}
async function app(api, tty, json) {
  const data = [];
  const stream = {
    isTTY: tty,
    columns: 100,
    write(s) {
      data.push(normalize(s));
      return true;
    },
  };
  const Base = tty ? api.TTYOutputStrategy : api.StreamOutputStrategy;
  class Output extends Base {
    constructor(options) {
      assert.equal(options.stream, json ? process.stderr : process.stdout);
      super({ ...options, stream });
    }
  }
  const isolated = {
    ...api,
    [tty ? "TTYOutputStrategy" : "StreamOutputStrategy"]: Output,
  };
  const saved = process.argv;
  let log;
  try {
    process.argv = ["node", "cap", ...(json ? ["--json"] : [])];
    log = cap("log", {
      "@ionic/cli-framework-output": isolated,
      "./util/term": { isInteractive: () => tty },
      prompts: { prompt: async (opts) => ({ name: opts.name }) },
    });
  } finally {
    process.argv = saved;
  }
  assert.ok(log.output instanceof Output);
  const { runTask } = cap("common", { "./log": log });
  const messages = [
    "",
    "copy files",
    "install pods\nsync ios",
    "  build  ",
    "α\n\n✓ done",
    "🌎 android",
    "x".repeat(125),
    "a\r\nb",
    "一 two\n三",
  ];
  for (const level of ["debug", "info", "warn", "error", "msg"])
    for (const m of messages) log.logger[level](m);
  log.output.write("ID       Device\n");
  log.logSuccess("built");
  assert.deepEqual(await log.logPrompt("Name?\nID?", { name: "build" }), {
    name: "build",
  });
  const value = { ok: true };
  assert.equal(await runTask("Copying assets", async () => value), value);
  const problem = new Error("build failed");
  await assert.rejects(
    runTask("Gradle", async () => {
      throw problem;
    }),
    (e) => e === problem,
  );
  return data;
}

async function main() {
  for (const tty of [false, true])
    for (const json of [false, true]) {
      const reference = await app(original, tty, json),
        actual = await app(own, tty, json);
      assert.deepEqual(actual, reference);
    }
  console.log(
    "Capacitor 8.2.0 log.js and common.runTask passed in four TTY/stream and JSON combinations.",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
