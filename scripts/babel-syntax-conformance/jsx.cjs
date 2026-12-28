"use strict";
const assert = require("node:assert/strict");
const {
  candidate,
  fromCore,
  configure,
  parse,
  transform,
} = require("./harness.cjs");
const own = candidate("vbabel-plugin-syntax-jsx").default;
const refs = [
  require("@babel/plugin-syntax-jsx").default,
  fromCore("@babel/plugin-syntax-jsx").default,
];
const cases = [
  'export const Row = ({value}) => <td title="a &amp; b">{value}</td>',
  "const list = <>{items.map(item=><Item key={item.id} {...item}/>)}</>",
  "const label = <Box sx={{m:2}}>{ok ? <A /> : null}</Box>",
  'const picture = <svg><path d="M0 0"/></svg>',
  'const page = <View.Header title="π">{/* marker */}例</View.Header>',
  "function Form(){return <input onChange={e=>save(e.target.value)} />}",
  "const el = <A></B>",
  "const el = <div attr=>",
];
let comparisons = 0;
for (const ref of refs) {
  for (const source of cases) {
    const expected = transform(source, "View.jsx", [ref]);
    const observed = transform(source, "View.jsx", [own]);
    assert.deepEqual(observed, expected);
    if (!expected.rejected) assert.match(observed.code, /</);
    const a = parse(source, configure(own)),
      b = parse(source, configure(ref));
    assert.deepEqual(a, b);
    assert.equal(Boolean(a.rejected), Boolean(expected.rejected));
    comparisons++;
  }
  for (const flag of ["typescript", ["typescript", { dts: false }]]) {
    const code = "const n = <number>raw";
    assert.deepEqual(configure(own, [flag]), [flag]);
    const actual = parse(code, configure(own, [flag]));
    assert.deepEqual(actual, parse(code, configure(ref, [flag])));
    assert.equal(
      actual.program.body[0].declarations[0].init.type,
      "TSTypeAssertion",
    );
  }
  const preset = fromCore("@babel/preset-typescript").default;
  for (const code of [
    "const a: number = 1",
    "const Row = <T,>(p:T)=><Cell value={p}/>",
    "const el = <span>{count as number}</span>",
  ]) {
    for (const file of ["Example.tsx", "Example.ts"]) {
      const actual = transform(code, file, [own], [preset]);
      assert.deepEqual(actual, transform(code, file, [ref], [preset]));
      if (file.endsWith(".tsx")) assert(!actual.rejected);
      comparisons++;
    }
  }
  for (const entry of ["jsx", ["jsx", {}]]) {
    const seed = ["classProperties", entry];
    const upstream = configure(ref, seed),
      actual = configure(own, seed);
    assert.equal(upstream.length, 3);
    assert.deepEqual(actual, seed);
    assert.deepEqual(parse(cases[1], actual), parse(cases[1], upstream));
  }
}
console.log(
  comparisons,
  "JSX and TypeScript preset comparisons, angle assertions and duplicate setup checked.",
);
