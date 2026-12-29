"use strict";
const assert = require("node:assert/strict");
const { folder, tsx, samples } = require("./examples.cjs");
const { parse } = require("@babel/parser");
const core = require("@babel/core");
const walk = require(folder("vbabel-traverse")).default;
const reference = require("@babel/traverse").default;
const refresh = require(folder("vreact-refresh") + "/index.cjs");
const modules = [
  ...samples.map((s) => s[1]),
  "import {useScore} from 'data'; export const Score = memo(forwardRef((props,ref)=>{const n=useScore(props);return <b ref={ref}>{n}</b>}));",
  "const Btn=styled('button');export function Form(){const [v,set]=useState(0);return <Btn onClick={()=>set(v+1)}>{v}</Btn>}",
  "export function useCount(){return useService().useCount()} export default memo(()=>useCount());",
  "import * as React from 'react'; export function Panel<T>(props:Props<T>){const item=React.useMemo(()=>props.value,[props]);return <View<T> data={item}/>}",
  "const _family=1; const _track=1; export function Box(){const a=useState(2);return <span>{a}</span>}",
  "let hits=0;function calc(x){for(let i=0;i<x;i++){hits+=i}return hits}export {calc};",
  "export class View{#value=2;read(){return this.#value}}",
  Array.from(
    { length: 15 },
    (_, i) => "export const Card" + i + "=memo(()=>useCard(" + i + "));",
  ).join("\n"),
];
function summary(traverse, text) {
  const rows = [];
  traverse(parse(text, tsx), {
    enter(p) {
      rows.push([p.type, p.key, p.listKey ?? null]);
    },
    ReferencedIdentifier(p) {
      rows.push([
        "reference",
        p.node.name,
        p.scope.getBinding(p.node.name)?.kind,
      ]);
    },
    Scope(p) {
      for (const b of Object.values(p.scope.bindings)) {
        rows.push([
          b.identifier.name,
          b.kind,
          b.path.type,
          b.constant,
          b.referencePaths.map((r) => [r.node.start, r.type]),
        ]);
      }
    },
    "CallExpression|OptionalCallExpression": {
      exit(p) {
        rows.push(["call", p.node.end]);
      },
    },
  });
  return rows;
}
for (const text of modules)
  assert.deepEqual(summary(walk, text), summary(reference, text));
require("./core-fixture.cjs")(["traverse"], (babel) => {
  const options = {
    configFile: false,
    babelrc: false,
    filename: "View.tsx",
    sourceMaps: true,
    parserOpts: tsx,
    plugins: [[refresh, { skipEnvCheck: true }]],
  };
  for (const text of modules) {
    const actual = babel.transformSync(text, options);
    const expected = core.transformSync(text, options);
    assert.equal(actual.code, expected.code);
    assert.deepEqual(actual.map, expected.map);
  }
  console.log(
    modules.length +
      " visitor traces, Fast Refresh transforms and maps through Core " +
      babel.version,
  );
});
