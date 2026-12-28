"use strict";
const assert = require("node:assert/strict");
const { compile, candidate, rebind } = require("./host.cjs");
const pkg = candidate("vbabel-plugin-transform-modules-commonjs");
const controls = [
  require("@babel/plugin-transform-modules-commonjs"),
  require("../babel-plugin-utils-conformance/node_modules/@babel/plugin-transform-modules-commonjs"),
];
const plugin = pkg.default;
async function check() {
  await require("./module-checks.cjs")(
    plugin,
    controls.map((p) => p.default),
  );
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

function execute(impl, source, opts, load, options = {}) {
  const { code, map } = compile(source, [[impl, opts]], options);
  assert(map.mappings.length);
  const mod = { exports: {} };
  Function("module", "exports", "require", code).call(
    mod.exports,
    mod,
    mod.exports,
    load,
  );
  return mod.exports;
}
function loading(impl, source, lazy) {
  const seen = [];
  const api = execute(impl, source, { lazy }, (key) => {
    seen.push(key);
    return { v: seen.length };
  });
  return [seen.slice(), api.read(), api.read(), seen];
}
const mixed = 'import "init";import {v} from "init";export const read=()=>v';
for (const { default: other } of controls)
  assert.deepEqual(loading(other, mixed, true)[0], []);
assert.deepEqual(loading(plugin, mixed, true), [["init"], 1, 1, ["init"]]);
for (const { default: impl } of [...controls, pkg]) {
  for (const lazy of [false, true, ["./local"], (s) => s === "data"]) {
    const source =
      'import "start";import {v} from "data";import {v as n} from "./local";export const read=()=>[v,n]';
    assert.deepEqual(
      loading(impl, source, lazy),
      loading(controls[0].default, source, lazy),
    );
  }
  let calls = 0;
  const lazy = execute(
    impl,
    'import {v} from "retry";export const read=()=>v',
    { lazy: true },
    () => {
      if (!calls++) throw Error("try again");
      return { v: 22 };
    },
  );
  assert.throws(lazy.read, /try again/);
  assert.equal(lazy.read(), 22);
  assert.equal(lazy.read(), 22);
  assert.equal(calls, 2);
  const star = execute(
    impl,
    'export {default as fallback} from "item";export * from "item"',
    { lazy: true },
    () => ({ n: 3 }),
  );
  assert.equal(star.n, 3);
  assert.equal(star.fallback.n, 3);
  const shadow = execute(
    impl,
    "const require=1,module=2,exports=3,__dirname=4,__filename=5;export default require+module+exports+__dirname+__filename;",
    {},
    null,
  );
  assert.equal(shadow.default, 15);
  const cjs = execute(impl, "exports.a=1;module.exports.b=2;", {}, null, {
    sourceType: "script",
  });
  assert.deepEqual(cjs, { a: 1, b: 2 });
  const meta = execute(
    impl,
    "export const read=()=>module.exports;export const safe=(exports)=>exports.a;",
    { allowCommonJSExports: false },
  );
  assert.throws(meta.read, /module/);
  assert.equal(meta.safe({ a: 5 }), 5);
  const assumptions = execute(
    impl,
    'export {v} from "item";',
    {},
    () => ({ v: 88 }),
    { assumptions: { enumerableModuleMeta: true, constantReexports: true } },
  );
  assert.equal(assumptions.v, 88);
  assert(Object.keys(assumptions).includes("__esModule"));
  const seen = [];
  const source = 'import {n} from "item"; export const sum:number=n+3';
  const preset = rebind(
    require.resolve("../babel-plugin-utils-conformance/node_modules/@babel/preset-typescript"),
    {
      "@babel/plugin-transform-modules-commonjs": {
        __esModule: true,
        default: (...args) => {
          seen.push("cts");
          return impl(...args);
        },
      },
    },
  ).default;
  const { code } = compile(source, [], {
    filename: "example.cts",
    presets: [preset],
  });
  const data = {};
  Function("exports", "require", code)(data, () => ({ n: 4 }));
  assert.equal(data.sum, 7);
  assert.deepEqual(seen, ["cts"]);
}
const hook = () => ({
  pre(file) {
    pkg.defineCommonJSHook(file, {
      name: "forward",
      getWrapperPayload(source) {
        return source === "lib" ? "test" : null;
      },
      wrapReference(node, token) {
        assert.equal(token, "test");
        return { type: "CallExpression", callee: node, arguments: [] };
      },
      buildRequireWrapper(name, init, token, used) {
        assert.equal(used, true);
        assert.equal(token, "test");
        return {
          type: "FunctionDeclaration",
          id: { type: "Identifier", name },
          params: [],
          body: {
            type: "BlockStatement",
            body: [{ type: "ReturnStatement", argument: init }],
          },
        };
      },
    });
  },
});
const wrapped = 'import {v} from "lib"; export const read=()=>v;';
const { code } = compile(wrapped, [hook, plugin]);
const mod = {};
let loads = 0;
Function("require", "exports", code)(() => ({ v: ++loads }), mod);
assert.equal(loads, 0);
assert.equal(mod.read(), 1);
assert.equal(mod.read(), 2);
assert.deepEqual(loading(plugin, wrapped, false), [["lib"], 1, 1, ["lib"]]);
console.log(
  "Loading policy, side effects, retries, shadowing, hooks and TypeScript preset passed",
);
