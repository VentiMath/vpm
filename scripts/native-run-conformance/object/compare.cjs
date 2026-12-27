"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { candidate, rebind } = require("../fixture.cjs");
const ionic = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules/@ionic",
);
const reference = require(path.join(ionic, "utils-object"));
const vpm = candidate("vionic-utils-object");
function windows(api) {
  return rebind(path.join(ionic, "utils-process/dist/index.js"), {
    "@ionic/utils-terminal": { TERMINAL_INFO: { windows: true } },
    "@ionic/utils-object": api,
  }).createProcessEnv;
}
const make = windows(vpm),
  baseline = windows(reference);
const tag = Symbol("Path");
const base = Object.freeze({
  Path: "C:/sdk",
  TEMP: "temp",
  PATHEXT: ".EXE;.CMD",
  [tag]: "private",
});
const names = [
  "path",
  "pathext",
  "temp",
  "android_home",
  "JAVA_HOME",
  "føø",
  "a.b",
  "",
  "0",
  tag,
];
function mixed(key, i) {
  return typeof key === "symbol"
    ? key
    : [...key]
        .map((c, j) => (i & (1 << j) ? c.toUpperCase() : c.toLowerCase()))
        .join("");
}
let count = 0;
for (let seed = 0; seed < 64; seed++) {
  const patch = Object.freeze({
    [mixed("path", seed)]: "/a;/b",
    [mixed("temp", seed)]: undefined,
  });
  const a = make(base, patch),
    b = baseline(base, patch);
  assert.deepEqual({ ...a }, { ...b });
  assert.equal(a.PATH, "/a;/b");
  for (let i = 0; i < 100; i++) {
    const raw = names[(seed + 3 * i) % names.length],
      key = mixed(raw, i * 29 + seed),
      probe = mixed(raw, i * 47 + 31);
    if ((i + seed) % 3 === 0) assert.equal(delete a[key], delete b[key]);
    else {
      const value = i % 7 ? String(i) : undefined;
      a[key] = value;
      b[key] = value;
    }
    assert.equal(probe in a, probe in b);
    assert.equal(a[probe], b[probe]);
    assert.deepEqual(Reflect.ownKeys(a), Reflect.ownKeys(b));
    count++;
  }
  assert.deepEqual({ ...a }, { ...b });
}
const vars = JSON.parse('{"__PROTO__":"keep","CONSTRUCTOR":"bin"}');
assert.equal(Object.hasOwn(baseline(vars), "__proto__"), false);
assert.deepEqual(
  { ...make(vars) },
  { ["__proto__"]: "keep", constructor: "bin" },
);
assert.equal("constructor" in make(), false);
assert.equal("constructor" in baseline(), true);
console.log(
  "Ionic utils-process 2.1.12, simulated Windows:",
  count,
  "key operations match, prototype keys checked separately.",
);
