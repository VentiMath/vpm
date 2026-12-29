"use strict";
// Load the pinned runner and in-process worker with only their selected
// dependencies replaced. Use real directories, transforms and atomic writes.
const { compileFunction } = require("node:vm");
const { createRequire } = require("node:module");
const path = require("node:path");
const native = require("node:fs");
const assert = require("node:assert/strict");
const { rebind } = require("../native-run-conformance/fixture.cjs");
const local = createRequire(
  path.join(__dirname, "worker-control/package.json"),
);
async function batch(fs, async, { download, atomic, matcher } = {}) {
  const directory = native.mkdtempSync(
    path.join(require("node:os").tmpdir(), "vpm-codemod-"),
  );
  try {
    const root = path.join(directory, "source"),
      sub = path.join(root, "nested");
    native.mkdirSync(sub, { recursive: true });
    const transform = path.join(directory, "convert.cjs");
    native.writeFileSync(
      transform,
      `module.exports=async ({source},api)=>{
   if(source.includes("SKIP")) return null;
   if(source.includes("KEEP")) return source;
   const j=api.jscodeshift; const program=j(source);
   program.find(j.Identifier,{name:"before"}).forEach(({node})=>{node.name="after"});
   return program.toSource();
 }`,
    );
    for (let i = 0; i < 24; i++)
      native.writeFileSync(
        path.join(i % 2 ? sub : root, i + ".ts"),
        i === 1
          ? "// SKIP"
          : i === 3
            ? "// KEEP"
            : "const before: number = " + i + ";\n",
      );
    native.writeFileSync(path.join(sub, "avoid.txt"), "before");
    const excluded = path.join(sub, "omit.ts");
    if (matcher) native.writeFileSync(excluded, "const before = 3;");
    const counts = {};
    const watch = (api, key) =>
      function (...args) {
        counts[key] = (counts[key] ?? 0) + 1;
        return api[key](...args);
      };
    const observed = Object.create(fs);
    for (const key of ["stat", "lstat", "readdir", "readFile", "existsSync"])
      observed[key] = watch(fs, key);
    const file = local.resolve("jscodeshift/src/Worker.js");
    const fromWorker = createRequire(file);
    const worker = { parent: module, exports: {} };
    function load(id) {
      if (id === "graceful-fs") return observed;
      if (id === "neo-async") return { each: watch(async, "each") };
      if (id === "write-file-atomic" && atomic) return atomic;
      return fromWorker(id);
    }
    compileFunction(
      native.readFileSync(file, "utf8"),
      ["require", "exports", "module", "__filename", "__dirname"],
      { filename: file },
    )(load, worker.exports, worker, file, path.dirname(file));
    const overrides = {};
    if (matcher)
      overrides["./ignoreFiles"] = rebind(
        local.resolve("jscodeshift/src/ignoreFiles.js"),
        { micromatch: matcher },
      );
    let input = transform;
    if (download) {
      input = "https://example.invalid/convert.cjs";
      const { Readable } = require("node:stream");
      const source = native.readFileSync(transform);
      // Supply local bytes only. The real runner writes the file, closes
      // the descriptor and passes the new filename to the real worker.
      overrides.https = {
        get(url, receive) {
          assert.equal(url, input);
          const stream = Readable.from([
            source.subarray(0, 24),
            source.subarray(24),
          ]);
          receive(stream);
          return stream;
        },
      };
      overrides.tmp = download;
    }
    const runner = rebind(local.resolve("jscodeshift/src/Runner.js"), {
      "graceful-fs": observed,
      "./Worker": worker.exports,
      ...overrides,
    });
    const result = await runner.run(input, [root], {
      ...(matcher ? { ignorePattern: ["**/omit*.ts", "**/*.js"] } : {}),
      extensions: "ts",
      parser: "ts",
      runInBand: true,
      silent: true,
      babel: false,
    });
    const { timeElapsed, ...summary } = result;
    assert.deepEqual(summary, {
      error: 0,
      ok: 22,
      nochange: 1,
      skip: 1,
      stats: {},
    });
    assert.deepEqual(counts, {
      ...(download ? {} : { existsSync: 1 }),
      lstat: 1,
      readdir: 2,
      stat: matcher ? 27 : 26,
      each: 1,
      readFile: 24,
    });
    for (let i = 0; i < 24; i++)
      assert.equal(
        native.readFileSync(path.join(i % 2 ? sub : root, i + ".ts"), "utf8"),
        i === 1
          ? "// SKIP"
          : i === 3
            ? "// KEEP"
            : "const after: number = " + i + ";\n",
      );
    assert.equal(
      native.readFileSync(path.join(sub, "avoid.txt"), "utf8"),
      "before",
    );
    if (matcher)
      assert.equal(native.readFileSync(excluded, "utf8"), "const before = 3;");
    return { counts, summary };
  } finally {
    native.rmSync(directory, { recursive: true, force: true });
  }
}
module.exports = { batch, local };
