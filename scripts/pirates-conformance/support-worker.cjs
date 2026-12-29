"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const [side, base] = process.argv.slice(2);
const support =
  side === "control"
    ? require("source-map-support")
    : candidate("vsource-map-support");
let calls = 0,
  transform;
const hooks = rebind(
  require.resolve("./node_modules/@babel/register/lib/hook.cjs"),
  {
    pirates: {
      addHook(fn, opts) {
        transform = fn;
        return require("pirates").addHook(fn, opts);
      },
    },
    "source-map-support": {
      install(options) {
        calls++;
        assert.equal(options.environment, "node");
        assert.equal(options.handleUncaughtExceptions, false);
        support.install(options);
      },
    },
  },
);
const register = rebind(
  require.resolve("./node_modules/@babel/register/lib/node.cjs"),
  { "./hook.cjs": hooks },
);
const rows = [];
try {
  for (const direct of [true, false])
    for (const compact of [true, false])
      for (const ext of [".js", ".ts", ".tsx"]) {
        const filename = path.join(base, "mod" + rows.length + ext);
        register({
          extensions: [ext],
          babelrc: false,
          configFile: false,
          compact,
          sourceMaps: true,
          cache: false,
          ignore: [],
          only: [(x) => x === filename],
        });
        const code = [
          "// location fixture",
          "",
          "module.exports = function run() {",
          "  const number = 5;",
          "  if (number > 2) {",
          '    throw new Error("example");',
          "  }",
          "};",
        ].join("\n");
        fs.writeFileSync(filename, code);
        let run;
        if (direct) {
          const transformed = transform(
            code.replace("module.exports", "globalThis.vpmMappedRun"),
            filename,
          );
          require("node:vm").runInThisContext(transformed, { filename });
          run = globalThis.vpmMappedRun;
          delete globalThis.vpmMappedRun;
        } else run = require(filename);
        const entry = support.retrieveSourceMap(filename);
        assert.ok(entry?.map, "No transform for " + ext);
        const c = new (require("source-map").SourceMapConsumer)(entry.map);
        let mapped = 0;
        c.eachMapping((m) => {
          const p = { line: m.generatedLine, column: m.generatedColumn };
          const result = support.mapSourcePosition({ ...p, source: filename });
          assert.deepEqual(result, c.originalPositionFor(p));
          mapped++;
        });
        let error;
        try {
          run();
        } catch (e) {
          error = e;
        }
        const frame = error.stack.split("\n")[1],
          match = frame.match(/:(\d+):(\d+)\)?$/);
        assert.ok(frame.includes(filename), frame);
        const excerpt = support.getErrorSource(error);
        // In Bun's CommonJS path, Babel sees a rewritten module. Its map
        // describes that intermediate text. Also feed the original directly
        // to the same hook above to check exact disk positions on both engines.
        if (
          direct ||
          !process.versions.bun ||
          entry.map.sourcesContent[0] === code
        ) {
          assert.equal(match[1], "6", frame);
          assert.equal(match[2], "11", frame);
          assert.ok(
            excerpt?.includes('throw new Error("example")'),
            String(excerpt),
          );
        }
        assert.ok(mapped > 0);
        rows.push([ext, compact, mapped, ...match.slice(1), excerpt]);
      }
  assert.equal(calls, 1);
  process.stdout.write(JSON.stringify(rows));
} finally {
  register.revert();
  support.uninstall?.();
}
