import h = require("vbabel-helpers");
const deps: readonly string[] = h.getDependencies("defineProperty");
h.get("toPropertyKey", undefined, "key", [], (ast, name, map) => {
  map((node) => node);
  ast.body.push({ type: "EmptyStatement" });
});
// @ts-expect-error A dependency resolver must supply syntax nodes
h.get("defineProperty", (name) => name);
