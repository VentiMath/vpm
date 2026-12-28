import m = require("vbabel-helper-module-imports");
declare const path: m.ImportPath;
const result: null = m.addSideEffect(path, "test");
const n: m.ImportReference = m.addNamespace(path, "x");
if (n.type === "Identifier") n.name;
// @ts-expect-error missing source
m.addDefault(path);
