"use strict";
const assert = require("node:assert/strict");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const babel = require("@babel/core");
const { plugins } = require("./plugins.cjs");
const own = candidate("vbabel-helper-plugin-utils");
const refs = ["helper-app", "helper-nested", "@babel/helper-plugin-utils"].map(
  (n) => require(n),
);

function probe(lib) {
  const methods = {
    assertVersion(n) {
      return n;
    },
    targets() {
      return { node: "24" };
    },
    assumption(key) {
      return key === "noDocumentAll";
    },
    addExternalDependency(file) {
      return file;
    },
  };
  const result = [];
  for (const builder of [lib.declare, lib.declarePreset]) {
    for (let mask = 0; mask < 16; mask++) {
      const api = { version: babel.version };
      Object.keys(methods).forEach((name, i) => {
        if (mask & (1 << i)) api[name] = methods[name];
      });
      Object.freeze(api);
      const factory = builder((instance, opts, dir) => {
        const checks = [];
        for (const constraint of [7, ">=7.12", 8]) {
          try {
            checks.push(instance.assertVersion(constraint));
          } catch (e) {
            checks.push([e.code, e.version, e.range]);
          }
        }
        return [
          api === instance,
          opts,
          dir,
          checks,
          instance.targets(),
          instance.assumption("noDocumentAll"),
          instance.addExternalDependency("cfg"),
        ];
      });
      for (const opts of [undefined, null, { development: true }])
        result.push(factory(api, opts, "/workspace"));
    }
  }
  return result;
}
function observe(lib) {
  const p = plugins(lib);
  const rows = [];
  const jsx = [
    "export const Panel=({title})=><section title={title}><span>{title}</span></section>",
    'const label=<><Link to="/a" />{"label"}</>',
    "class Menu extends React.Component {render(){return <Item />}}",
    'export default function App(){return <svg><path d="M0 0"/></svg>}',
  ];
  const ts = [
    "interface User { name:string };export const name=(user:User)=>user.name",
    'import type { App } from "./app";const refs:App[]=[];export {refs}',
    "enum Size{Small, Large};const chosen:Size=Size.Small;",
    "export class Score{constructor(public points:number){}}",
    "const identity=<T,>(arg:T):T=>arg;export const a=identity<number>(5)",
    'type Row={id?:string};export const id=(r:Row)=>r.id ?? "none"',
  ];
  function transform(code, options, filename) {
    const result = babel.transformSync(code, {
      configFile: false,
      babelrc: false,
      filename,
      sourceMaps: true,
      ...options,
    });
    rows.push([result.code, result.map.mappings]);
    return result.code;
  }
  for (const code of jsx) {
    const output = transform(
      code,
      { parserOpts: { plugins: ["jsx"] }, plugins: [p.self, p.source] },
      "Page.jsx",
    );
    assert.match(output, /__source/);
    assert.match(output, /__self/);
  }
  for (const code of ts) {
    transform(code, { plugins: [p.syntax] }, "Page.ts");
    for (const onlyRemoveTypeImports of [true, false]) {
      const opts = { onlyRemoveTypeImports };
      transform(code, { plugins: [[p.ts, opts]] }, "Page.ts");
      transform(code, { presets: [[p.preset, opts]] }, "Page.ts");
    }
  }
  const component = "export const Score = ({n}:{n:number}) => <span>{n}</span>";
  const output = transform(
    component,
    { presets: [p.preset], plugins: [p.self, p.source] },
    "Score.tsx",
  );
  assert(!output.includes("number"));
  assert.match(output, /__source/);
  return rows;
}
const shape = probe(own),
  output = observe(own);
const host = Object.create(
  Object.freeze({
    version: babel.version,
    assertVersion() {
      return 7;
    },
  }),
);
Object.defineProperty(host, "privateState", { value: 23 });
Object.freeze(host);
for (const ref of refs) {
  assert.deepEqual(shape, probe(ref));
  assert.deepEqual(output, observe(ref));
  const actual = ref.declare((a) => a)(host);
  assert.equal(actual.assertVersion, undefined);
  assert.equal(actual.privateState, undefined);
}
const kept = own.declare((a) => a)(host);
assert.equal(kept.assertVersion(), 7);
assert.equal(kept.privateState, 23);
console.log(
  shape.length,
  "factory calls and",
  output.length,
  "Babel transforms with source map mappings match all three references. Partial API inheritance regression checked.",
);
