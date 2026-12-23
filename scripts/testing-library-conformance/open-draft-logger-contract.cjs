"use strict";
const assert = require("node:assert/strict"),
  vm = require("node:vm"),
  { buildSync } = require("esbuild");
const { directory } = require("./caller.cjs");
const pkg = "vopen-draft-logger",
  ref = "@open-draft/logger";
function pack(candidate, body) {
  const bundle = buildSync({
    stdin: { contents: body, resolveDir: __dirname + "/logger-control" },
    platform: "browser",
    format: "iife",
    bundle: true,
    write: false,
    metafile: true,
    alias: candidate ? { [ref]: directory(pkg) + "/index.mjs" } : {},
  });
  const files = Object.keys(bundle.metafile.inputs);
  assert.equal(
    files.some((f) => f.includes(pkg + "/index.mjs")),
    candidate,
  );
  assert.equal(
    files.some((f) => f.includes("node_modules/" + ref + "/")),
    !candidate,
  );
  return new vm.Script(bundle.outputFiles[0].text);
}
function scenario(script, node, DEBUG, LOG_LEVEL) {
  const rows = [];
  const save =
    (k) =>
    (...args) =>
      rows.push([k, ...args]);
  const env = { DEBUG, LOG_LEVEL };
  const ctx = {
    ...env,
    performance: { now: () => 42 },
    console: { log: save("log"), error: save("err"), warn: save("warn") },
    TransformStream,
    ReadableStream,
    WritableStream,
    AbortSignal,
    Request,
    Response,
    Headers,
    URL,
    TextEncoder,
    TextDecoder,
    AbortController,
    EventTarget,
    Event,
    setTimeout,
    clearTimeout,
    queueMicrotask,
    crypto: globalThis.crypto,
  };
  if (node)
    ctx.process = {
      env,
      versions: { node: "24.0.0" },
      release: { name: "node" },
      stdout: { write: save("out") },
      stderr: { write: save("err") },
    };
  else ctx.window = ctx;
  script.runInNewContext(ctx);
  return { rows, ctx };
}
function snapshot(rows) {
  return rows.map((row) =>
    row.map((x) => String(x).replace(/\d\d:\d\d:\d\d:\d{1,3}/g, "TIME")),
  );
}
const script = `import {Logger} from "@open-draft/logger";globalThis.logger=new Logger("worker").extend("get")`;
const [app, vpm] = [false, true].map((c) => pack(c, script));
let total = 0;
for (const server of [true, false])
  for (const flag of [
    undefined,
    "0",
    "1",
    "true",
    "worker",
    "worker:get",
    "other",
    "work",
  ])
    for (const level of [
      undefined,
      "warning",
      "debug",
      "error",
      "info",
      "success",
    ]) {
      const [a, b] = [app, vpm].map((script) => {
        const { rows, ctx } = scenario(script, server, flag, level);
        const log = ctx.logger;
        log.only(() => rows.push(["only"]));
        log.info("served %s", "page", { ok: true })?.("done");
        log.success("found %d results", 2);
        log.warning("missing %s", "page");
        log.error("failed", null);
        if (rows.some(([k]) => k === "only")) log.debug("active");
        return snapshot(rows);
      });
      assert.deepEqual(b, a, JSON.stringify({ server, flag, level }));
      total++;
    }
for (const server of [false, true]) {
  const probe = (s) => {
    const { rows, ctx } = scenario(s, server);
    ctx.logger.debug("silent");
    return rows.length;
  };
  assert.equal(probe(app), 1);
  assert.equal(probe(vpm), 0);
  const { rows, ctx } = scenario(vpm, server, "1");
  const data = {};
  data.self = data;
  ctx.logger.info("request", data);
  assert.match(JSON.stringify(rows), /unserializable/);
}
// The caller remains the installed browser interceptor. All activity stays in this VM.
function exercise(c) {
  const script = pack(
    c,
    `
 import {BatchInterceptor} from "@mswjs/interceptors"
 import {FetchInterceptor} from "@mswjs/interceptors/fetch"
 const initial = globalThis.fetch = async () => new Response("unexpected")
 const batch = new BatchInterceptor({name:"practice",interceptors:[new FetchInterceptor()]})
 batch.on("request",({controller})=>controller.respondWith(new Response("mocked",{status:201})))
 batch.apply()
 globalThis.done=(async()=>{try{
 const r=await fetch("https://practice.invalid/round")
 return [r.status,await r.text()]
 }finally{batch.dispose(); globalThis.clean=fetch===initial}})()
 `,
  );
  return scenario(script, false, "1");
}
async function check() {
  const observed = [];
  for (const candidate of [false, true]) {
    const { rows, ctx } = exercise(candidate);
    assert.deepEqual(Array.from(await ctx.done), [201, "mocked"]);
    assert.equal(ctx.clean, true);
    const lines = snapshot(rows).map((row) =>
      row[1].replace(/\d+\.\d+ms/g, "ms"),
    );
    assert.ok(lines.length >= 10);
    observed.push(lines);
  }
  assert.deepEqual(observed[1], observed[0]);
  console.log(
    total,
    "logger comparisons, disabled debug, circular data and MSW fetch lifecycle passed",
  );
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
