"use strict";
const assert = require("node:assert/strict");
const {
  callers,
  reference,
  wrappers,
  annotate,
  enums,
  candidate,
} = require("./callers.cjs");
const ref = require(wrappers),
  own = candidate("vbabel-helper-skip-transparent-expression-wrappers");
const types = require("@babel/types"),
  parser = require("@babel/parser"),
  traverse = require("@babel/traverse").default;
const all = new Set(types.TYPES);
const transparent = [];
for (const type of all) {
  const node = { type };
  assert.equal(
    own.isTransparentExprWrapper(node),
    ref.isTransparentExprWrapper(node),
    type,
  );
  if (ref.isTransparentExprWrapper(node)) transparent.push(type);
}
assert.equal(transparent.length, 6);
const leaf = { type: "Identifier", name: "cursor" };
let generated = 0;
function visit(node, depth) {
  assert.equal(
    own.skipTransparentExprWrapperNodes(node),
    ref.skipTransparentExprWrapperNodes(node),
  );
  generated++;
  if (depth)
    for (const type of transparent)
      visit(Object.freeze({ type, expression: node }), depth - 1);
}
visit(leaf, 5);
let paths = 0;
const seen = new Set();
for (const [mode, code] of [
  ["typescript", "(record as Record)!?.write?.((key satisfies string)!)"],
  ["typescript", "const x = <number>((input as unknown) as number)!"],
  ["flow", "(description: string).toString()"],
  ["typescript", "const fn=handler<string>; fn?.()"],
]) {
  const ast = parser.parse(code, {
    plugins: [mode],
    createParenthesizedExpressions: true,
  });
  traverse(ast, {
    enter(path) {
      const actual = own.skipTransparentExprWrappers(path);
      assert.equal(actual, ref.skipTransparentExprWrappers(path));
      assert.equal(own.skipTransparentExprWrapperNodes(path.node), actual.node);
      if (path !== actual) seen.add(path.node.type);
      paths++;
    },
  });
}
assert.deepEqual([...seen].sort(), transparent.sort());
const counts = {};
const observed = {};
for (const name of Object.keys(own)) {
  counts[name] = 0;
  observed[name] = (arg) => {
    counts[name]++;
    return own[name](arg);
  };
}
const transform = callers(observed, require(annotate));
const cases = [
  "const active = (user as User)?.roles?.[0]?.active;",
  "const result = (reader!.get)?.(name);",
  "const ok = (user satisfies User)?.loggedIn;",
  "const n = (<User>record)?.name?.trim();",
  "const n = (get()?.title!)?.toUpperCase();",
  "const v = (handler as Handler)?.(...args);",
  "const x = (fetchRow() as Row)?.[key()]?.load?.(arg);",
  "if ((row?.value as string)!) visit(row);",
  "delete (row!.metadata)?.[key];",
  "const view = <View>{(user as User)?.name}</View>;",
  "const ready = (cache?.[id] as Result) ?? fallback;",
];
for (const code of cases.concat(enums)) {
  const file = code.includes("<View>") ? "view.tsx" : "code.ts";
  const result = transform(code, file);
  assert.deepEqual(result, reference(code, file));
  assert.equal(result.rejected, undefined, code);
  assert(!result.code.includes("?."), code);
}
for (const n of Object.keys(counts)) assert(counts[n] > 0, n);
console.log(
  all.size,
  "node kinds,",
  generated,
  "wrapper chains,",
  paths,
  "paths,",
  cases.length + enums.length,
  "Babel transforms",
  counts,
);
