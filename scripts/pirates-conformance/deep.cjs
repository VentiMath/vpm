"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const reference = require("clone-deep");
const copy = candidate("vclone-deep");
const ts =
  require("../babel-plugin-utils-conformance/node_modules/@babel/preset-typescript").default;
const modules =
  require("../babel-plugin-utils-conformance/node_modules/@babel/plugin-transform-modules-commonjs").default;
require("./copy-options.cjs")(reference, copy);

const sparse = [{ a: 1 }, , undefined];
assert.equal(Object.hasOwn(reference(sparse), 1), true);
assert.equal(Object.hasOwn(copy(sparse), 1), false);
const record = JSON.parse('{"nested":{"__proto__":{"key":1}}}');
assert.equal(reference(record).nested.key, 1);
const out = copy(record).nested;
assert.equal(Object.getPrototypeOf(out), Object.prototype);
assert.equal(out.key, undefined);
assert.ok(Object.hasOwn(out, "__proto__"));
assert.notEqual(out.__proto__, record.nested.__proto__);
const cyclic = {};
cyclic.self = cyclic;
assert.throws(() => reference(cyclic), RangeError);
const result = copy(cyclic);
assert.equal(result.self, result);
const shared = { name: "ts" };
const pair = [shared, shared];
for (const fn of [reference, copy]) {
  const [first, second] = fn(pair);
  assert.notEqual(first, second);
  assert.notEqual(first, shared);
  assert.deepEqual(
    fn([{ opts: true }, new (class Example {})()], (x) => Object.keys(x)),
    [["opts"], []],
  );
}
console.log(
  "256 configuration comparisons, independent siblings, callback, cycle, sparse array and prototype checks passed",
);

async function transform(deep) {
  const worker = rebind(
    require.resolve("./node_modules/@babel/register/lib/worker/transform.cjs"),
    { "clone-deep": deep },
  );
  const ignore = [/parser-lib/, /flow-parser/, /recast/, /ast-types/];
  const options = {
    babelrc: false,
    configFile: false,
    cache: false,
    sourceMaps: true,
    presets: [[ts, { allowDeclareFields: true }]],
    plugins: [modules],
    ignore,
  };
  worker.setOptions(options);
  const refs = [];
  for (const method of [worker.transformSync, worker.transform]) {
    for (const [name, source] of [
      [
        "rename.ts",
        "type API={name:string}; export default (args:API)=>args.name;",
      ],
      [
        "visit.tsx",
        "export function visit<T>(v:T){return <div>{String(v)}</div>}",
      ],
      [
        "plugin.ts",
        "import type { Source } from './types'; export const run=(s:Source)=>s?.text ?? '';",
      ],
      ["parser-lib/index.ts", "invalid :)"],
      ["recast/index.ts", "invalid :)"],
    ]) {
      const result = await method(source, path.resolve(__dirname, name));
      if (name.includes("/")) assert.equal(result, null);
      else {
        assert.ok(result.map.mappings.length);
        assert.match(result.code, /exports\./);
        assert.doesNotMatch(result.code, /args:API|v:T|s:Source/);
        refs.push([result.code, result.map]);
      }
    }
  }
  return refs;
}
async function main() {
  await require("./worker.cjs")(copy);
  assert.deepEqual(await transform(copy), await transform(reference));
  console.log(
    "Babel Register TS/TSX code, complete maps and ignores match for ten sync/async calls",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
