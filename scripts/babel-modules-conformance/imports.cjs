"use strict";
const assert = require("node:assert/strict");
const { babel, candidate, inject } = require("./host.cjs");
const own = candidate("vbabel-helper-module-imports");
const options = [
  {},
  { importedInterop: "compiled" },
  { importedInterop: "uncompiled" },
  { nameHint: "Item" },
  { ensureLiveReference: true, ensureNoContext: true },
  { importingInterop: "node" },
  { importingInterop: "node", importedInterop: "compiled" },
  { importingInterop: "node", importedInterop: "uncompiled" },
  { importedType: "es6" },
  { importPosition: "after" },
];
let total = 0;
function perform(api, mode, method, opts) {
  const run = (helper, path) =>
    method === "addNamed"
      ? helper.addNamed(path, "value", "pkg", opts)
      : helper[method](path, "pkg", opts);
  const body =
    mode === "module"
      ? 'import { existing } from "pkg"; const _value=0;'
      : "const _value=0;";
  return inject(api, mode, body, run);
}
for (const ref of [
  require("imports-app"),
  require("@babel/helper-module-imports"),
]) {
  for (const mode of ["module", "script"]) {
    for (const method of [
      "addDefault",
      "addNamed",
      "addNamespace",
      "addSideEffect",
    ]) {
      for (const opts of options) {
        if (
          mode === "script" &&
          (opts.importPosition || opts.importedType === "es6")
        ) {
          for (const impl of [ref, own])
            assert.throws(() => perform(impl, mode, method, opts));
        } else {
          const expected = perform(ref, mode, method, opts);
          const actual = perform(own, mode, method, opts);
          assert.equal(
            actual,
            expected,
            JSON.stringify({ method, mode, opts }),
          );
        }
        total++;
      }
    }
  }
}
console.log(total, "checks");
for (const api of [
  require("imports-app"),
  require("@babel/helper-module-imports"),
  own,
]) {
  const source = inject(
    api,
    "module",
    'import lang from "pkg" with { type:"json" };',
    (m, p) => m.addNamed(p, "value", "pkg"),
  );
  const syntax = inject(api, "module", "", (m, p) =>
    m.addNamed(p, "first-item", "pkg"),
  );
  const parse = (code) =>
    babel.parseSync(code, {
      configFile: false,
      babelrc: false,
      sourceType: "module",
    });
  if (api === own) {
    const body = parse(source).program.body;
    assert.equal(body[0].specifiers[0].imported.name, "value");
    assert.equal(body[1].attributes[0].value.value, "json");
    assert.equal(
      parse(syntax).program.body[0].specifiers[0].imported.value,
      "first-item",
    );
  } else {
    assert.match(source, /import lang, \{ value as/);
    assert.throws(() => parse(syntax));
  }
}
const joined = inject(
  own,
  "module",
  'import type { Item } from "pkg"; const _value=1;',
  (m, p) => {
    const injector = new m.ImportInjector(p, { importedSource: "pkg" });
    const a = injector.addDefault({ nameHint: "Item" });
    const b = injector.addNamed("value");
    injector.addSideEffect();
    assert.notEqual(a.name, "Item");
    assert.notEqual(b.name, "_value");
    return babel.types.arrayExpression([a, b]);
  },
);
assert.match(joined, /import _Item, \{ value as _value2 \}/);
assert.match(joined, /import type \{ Item \}/);
const script = inject(own, "script", "", (m, p) => {
  const f = m.addNamed(p, "callback", "pkg", {
    ensureLiveReference: true,
    ensureNoContext: true,
  });
  return babel.types.assignmentExpression(
    "=",
    babel.types.identifier("answer"),
    babel.types.callExpression(f, []),
  );
});
const invoke = Function(
  "require",
  '"use strict";let answer;' + script + ";return answer",
);
assert.equal(
  invoke(() => ({
    callback() {
      "use strict";
      return this;
    },
  })),
  undefined,
);
console.log(
  "attributes, quoted names, type-only imports, collisions and call context passed",
);
