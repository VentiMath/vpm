"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  { createRequire } = require("node:module");
const assert = require("node:assert/strict");
const { folder, samples, js, tsx } = require("./examples.cjs");
const root = folder("vbabel-generator");
const { generate } = require(root);
const parser = require("@babel/parser");
const metadata = new Set([
  "loc",
  "start",
  "end",
  "extra",
  "comments",
  "leadingComments",
  "innerComments",
  "trailingComments",
  "tokens",
  "errors",
]);
function structure(x) {
  return JSON.parse(
    JSON.stringify(x, (key, value) =>
      metadata.has(key)
        ? undefined
        : typeof value === "bigint"
          ? String(value) + "n"
          : value,
    ),
  );
}
function check(text, opts, compiler = parser) {
  const expected = parser.parse(text, opts);
  const ast = compiler === parser ? expected : compiler.parse(text, opts);
  for (const compact of [false, true]) {
    const result = generate(
      ast,
      { compact, sourceMaps: true, sourceFileName: "sample.tsx" },
      text,
    );
    const actual = parser.parse(result.code, opts);
    assert.deepEqual(
      structure(actual.program),
      structure(expected.program),
      text,
    );
    assert.equal(result.map.sourcesContent[0], text);
    assert.ok(result.rawMappings.length > 0);
    assert.equal(result.decodedMap.version, 3);
  }
}
const programs = samples.map(([, text, opts]) => [text, opts]);
programs.push(
  [
    "import {type Row, query as run} from './read'; export type View = Row & { id: number }; export {run as query}",
    tsx,
  ],
  [
    "interface A<T> extends Other<T> {readonly sample?: T; [key: string]: unknown; get(x: string): T} type List = readonly [key:string, number]; let waiting!: () => void;",
    tsx,
  ],
  [
    "class A extends B { #n = 1; constructor(private readonly db: Store) { super(); } save(...rows: string[]){return this.db?.doc('a')?.set({rows, n:this.#n})}}",
    tsx,
  ],
  [
    "class B { static { this.max = 5 } get value(){return this.x} set value(v){this.x=v} }",
    js,
  ],
  [
    "const fn = <T,>(v: T): T => v; export const label = <><b>A &amp; B</b><Button {...props} onClick={() => fn(3)} /></>",
    tsx,
  ],
  [
    "const {a, b = build(), ...others} = example; const xs = [a, , , ]; const t = `${a} / ${xs[0]}`",
    js,
  ],
  [
    "'use strict'; const n=22n; async function* iter(v){yield* v; yield await f(n)}",
    js,
  ],
  [
    "const el = obj?.a.b?.(x).c; const el2 = (obj?.a).b; const ok = (x ?? y) || z; const n = (-a) ** b ** c",
    js,
  ],
  [
    "for (let i=0;i<3;i++) { if(i) continue; out.push(i) } for (const x of xs) report(x)",
    js,
  ],
  [
    "function dispatch(x){try{switch(x){case 1: break;default:return /x/g.test(s) ? t : u}}catch(e){throw e}finally{end()}}",
    js,
  ],
  ["/* head */ export const sum = (a,b) => a /* left */ + b; // end", js],
  [
    "const id = (x: unknown): x is string => typeof x === 'string'; const wrap = (input: Row) => ({ input } satisfies Box);",
    tsx,
  ],
  [
    "const {x: local = 1} = obj; ({x: obj.x}=b); const y=(0, fn)(local); import('./view');",
    js,
  ],
);
const localParser = require(folder("vbabel-parser"));
for (const [text, opts] of programs) {
  check(text, opts);
  check(text, opts, localParser);
}
for (const text of [
  "class View extends Base implements ui.List<Item>, Disposable { label?: string; items!: Item[]; override render() { return format(this.items) } }",
  "function size(x: number): number; function size(x: number) { return x }",
  "declare const on: boolean; export = on ? start() : stop();",
  "const subscribe = (cb: () => void): (() => void) => { return () => cb() };",
  "const output = String.raw`\\underbrace{a}`;",
])
  check(text, tsx, localParser);
const expression = parser.parseExpression("a + b * c");
const operators = [
  "+",
  "-",
  "*",
  "/",
  "**",
  "||",
  "&&",
  "??",
  "&",
  "<<",
  "==",
  "<",
];
let pairs = 0;
for (const left of operators)
  for (const right of operators)
    for (const nested of ["left", "right"]) {
      const make = (op, a, b) => ({
        type: ["??", "||", "&&"].includes(op)
          ? "LogicalExpression"
          : "BinaryExpression",
        operator: op,
        left: a,
        right: b,
      });
      const [a, b, c] = [
        expression.left,
        expression.right.left,
        expression.right.right,
      ];
      const tree =
        nested === "left"
          ? make(left, make(right, a, b), c)
          : make(left, a, make(right, b, c));
      const code = generate(tree).code;
      assert.deepEqual(
        structure(parser.parseExpression(code)),
        structure(tree),
        code,
      );
      pairs++;
    }
// Run Babel Core unchanged with the VPM generator alone, then with the
// VPM parser and generator together. Resolve other imports from the fixture.
for (const useBoth of [false, true]) {
  const temp = fs.mkdtempSync(path.join(__dirname, "node_modules/.generate-"));
  try {
    const scope = path.join(temp, "node_modules/@babel");
    fs.cpSync(
      path.dirname(require.resolve("@babel/core/package.json")),
      path.join(scope, "core"),
      { recursive: true },
    );
    fs.symlinkSync(root, path.join(scope, "generator"), "dir");
    const load = createRequire(path.join(temp, "package.json"));
    const fromCore = createRequire(load.resolve("@babel/core"));
    assert.equal(
      fs.realpathSync(fromCore.resolve("@babel/generator/package.json")),
      fs.realpathSync(path.join(root, "package.json")),
    );
    if (useBoth) {
      fs.symlinkSync(
        folder("vbabel-parser"),
        path.join(scope, "parser"),
        "dir",
      );
      assert.equal(
        fs.realpathSync(fromCore.resolve("@babel/parser/package.json")),
        fs.realpathSync(path.join(folder("vbabel-parser"), "package.json")),
      );
    }
    const babel = load("@babel/core");
    assert.equal(babel.tokTypes.name.label, "name");
    for (const [, text, opts] of samples) {
      const built = babel.transformSync(text, {
        configFile: false,
        babelrc: false,
        filename: "sample.tsx",
        parserOpts: opts,
      });
      assert.deepEqual(
        structure(parser.parse(built.code, opts).program),
        structure(parser.parse(text, opts).program),
      );
    }
    const result = babel.transformSync("export const total = base + 2;", {
      babelrc: false,
      configFile: false,
      filename: "input.js",
      sourceMaps: true,
      plugins: [
        () => ({
          visitor: {
            Identifier(p) {
              if (p.node.name === "base") p.node.name = "subtotal";
            },
            NumericLiteral(p) {
              p.node.value += 1;
            },
          },
        }),
      ],
    });
    assert.match(result.code, /subtotal\s*\+\s*3/);
    assert.ok(result.map.mappings);
    assert.ok(result.map.names.includes("base"));
    console.log(
      programs.length +
        " modules through two parsers in two layouts, " +
        pairs +
        " operator trees and Babel Core " +
        babel.version +
        " edit with source map passed",
    );
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
// Two printing passes must lead back to the original token, including its
// original identifier after a rename and a change of layout.
const { TraceMap, originalPositionFor } = require(folder("vtrace-mapping"));
const original = "const total =\n  value + 2;";
const first = parser.parse(original, js);
first.program.body[0].declarations[0].init.left.name = "amount";
const mid = generate(
  first,
  { sourceMaps: true, sourceFileName: "original.js" },
  original,
);
const final = generate(
  parser.parse(mid.code, js),
  { sourceMaps: true, sourceFileName: "mid.js", inputSourceMap: mid.map },
  mid.code,
);
const trace = originalPositionFor(new TraceMap(final.map), {
  line: 1,
  column: final.code.indexOf("amount"),
});
assert.equal(trace.source, "original.js");
assert.equal(trace.line, 2);
assert.equal(trace.column, 2);
assert.equal(trace.name, "value");
assert.deepEqual(final.map.sourcesContent, [original]);
console.log("Two-pass original identifier position and source content checked");
