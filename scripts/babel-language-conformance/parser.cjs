"use strict";
const assert = require("node:assert/strict"),
  reference = require("@babel/parser");
const { folder, samples, tsx, js } = require("./examples.cjs");
const own = require(folder("vbabel-parser"));
// Compare occurrence counts as well as ranges. A repeated shorthand key
// and value are distinct identifier nodes at the same source position.
function signature(value, list = []) {
  if (Array.isArray(value)) for (const entry of value) signature(entry, list);
  else if (value?.type) {
    if (value.type.startsWith("TS") && !value.expression && !value.parameter)
      return list;
    if (value.type.startsWith("Comment")) return list;
    const {
      type,
      start,
      end,
      loc,
      name,
      operator,
      kind,
      optional,
      computed,
      shorthand,
    } = value;
    const literal =
      type === "TemplateElement"
        ? value.value.cooked
        : type.endsWith("Literal")
          ? String(value.value)
          : null;
    list.push(
      JSON.stringify([
        type,
        start,
        end,
        loc.start.line,
        loc.start.column,
        loc.end.line,
        loc.end.column,
        name,
        operator,
        kind,
        optional,
        computed,
        shorthand,
        literal,
      ]),
    );
    for (const entry of Object.values(value)) signature(entry, list);
  }
  return list;
}
const cases = samples.map(([, text, options]) => [text, options]);
cases.push(
  [
    "import a, { f as g } from 'pkg'; export {g}; export default async function go(x){return await a(g(x))}",
    js,
  ],
  [
    "const x = `data/${id}/path/${slug?.toLowerCase() ?? 'none'}`; api(ctx, ok ? 'GET' : 'DELETE', x);",
    js,
  ],
  [
    "class Example { constructor(public readonly db: Store){} async run(...args: string[]){ return this.db.collection(args[0]).doc(id).set({args}) } }",
    tsx,
  ],
  [
    "const o={async go({x:y},...args){ try {return y(...args)}catch(error){throw error} }, get n(){return 3}};",
    js,
  ],
  [
    "for (const [a, b] of rows) { if (b) continue; fn(a) } switch (n) {case 3: break; default: fn(3)}",
    js,
  ],
  [
    "type Index<K> = { [key: string]: K }; interface Box<T> { value: T }; const a = load<Box<Row>>(id) as Box<Row>",
    tsx,
  ],
  [
    "const view = <><b data-k={index}>{obj?.id}</b>{ok && <Label {...props}/>}</>",
    tsx,
  ],
  [
    "const arr = [1,,3]; const {a=2, b:renamed, ...rest} = obj; const [x,,z] = arr;",
    js,
  ],
);
for (const ref of [
  "doc(db,'a',id)",
  "db.collection('a').doc(id)",
  "doc(collection(db, 'a'))",
  "db?.collection('a')?.doc(id)",
  "doc(db, `items/${id}`)",
])
  for (const body of [
    "{id}",
    "{...row, answer: value ?? 0}",
    "build(row!)",
    "(row as Row)",
    "row satisfies Row",
  ])
    for (const write of [
      "setDoc(ptr, data)",
      "batch.set(ptr, data)",
      "ptr.set(data)",
      "ptr?.set?.(data)",
    ]) {
      cases.push([
        "// ignored doc('a')\r\nconst ptr = " +
          ref +
          "; const data = " +
          body +
          "; " +
          write +
          ";",
        tsx,
      ]);
    }
let count = 0;
for (const [text, options] of cases) {
  const a = reference.parse(text, options),
    b = own.parse(text, options);
  const expected = signature(a).sort();
  assert.deepEqual(signature(b).sort(), expected, text);
  count += expected.length;
}
const generic = "const copy = <T>(x: T): T => x;";
assert.throws(() => reference.parse(generic, tsx), SyntaxError);
assert.deepEqual(
  signature(own.parse(generic, tsx)).sort(),
  signature(
    reference.parse(generic, { ...js, plugins: ["typescript"] }),
  ).sort(),
);
console.log(
  cases.length +
    " modules, " +
    count +
    " node signatures and generic arrow disambiguation checked",
);
