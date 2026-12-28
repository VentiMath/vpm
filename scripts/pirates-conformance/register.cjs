"use strict";
const { rebind, candidate } = require("../native-run-conformance/fixture.cjs");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const Module = require("node:module");
const control = require("pirates"),
  subject = candidate("vpirates");
const table = Module._extensions;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "register-vpm-"));
let sequence = 0;
function load(source, extension, folder = "direct") {
  const dir = path.join(tmp, folder);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "worker" + ++sequence + extension);
  fs.writeFileSync(file, source);
  try {
    return require(file);
  } finally {
    delete require.cache[file];
  }
}

function registration(lib, preset) {
  const hooks = rebind(
    require.resolve("./node_modules/@babel/register/lib/hook.cjs"),
    { pirates: lib },
  );
  const register = rebind(
    require.resolve("./node_modules/@babel/register/lib/node.cjs"),
    { "./hook.cjs": hooks },
  );
  const cjs = candidate("vbabel-plugin-transform-modules-commonjs").default;
  const options = {
    babelrc: false,
    configFile: false,
    cache: false,
    sourceMaps: false,
    ignore: [],
    only: [(f) => f.includes(path.basename(tmp) + path.sep)],
    extensions: [...require("@babel/core").DEFAULT_EXTENSIONS, ".ts", ".tsx"],
    presets: [preset],
    plugins: [cjs],
  };
  const seen = [];
  let calls = 0;
  const reporter = () => ({
    visitor: {
      StringLiteral(p) {
        if (p.node.value === "sentinel") {
          calls++;
          p.node.value = "transformed";
        }
      },
    },
  });
  try {
    // Bun routes export syntax through its own ESM loader before
    // CommonJS hooks can run. Node also tests the export form.
    for (const ext of [".ts", ".tsx"]) {
      register({ ...options, plugins: [cjs, reporter] });
      const typed =
        "interface Data {n:number}; const value=<T,>(n:T):T=>n;module.exports.default=function change(data:Data){return ['sentinel',value(data.n)+1]}";
      const fallback =
        process.versions.bun && ext === ".tsx" && lib === control;
      if (fallback) {
        const start = calls;
        assert.throws(() => load(typed, ext));
        assert.equal(
          calls,
          start,
          "Bun rejects TSX before the control calls Babel",
        );
      }
      const run = load(
        fallback ? "module.exports.default=data=>['sentinel',data.n+1]" : typed,
        ext,
      ).default;
      seen.push(run({ n: 9 }));
      if (!process.versions.bun) {
        const es = load("export default (n:number)=>['sentinel',n+1]", ext);
        assert.deepEqual(es.default(3), ["transformed", 4]);
      }
    }
    register.revert();
    seen.push(load("module.exports='sentinel'", ".js"));
  } finally {
    register.revert();
  }
  assert.equal(calls, process.versions.bun ? 2 : 4);
  return seen;
}
function scenarios(lib) {
  const data = [];
  for (const kind of ["extensions", "exts", "extension", "ext"]) {
    const exts = [".js", ".cjs", ".jsx", ".ts", ".cts", ".tsx", ".vpm-test"];
    const seen = [];
    const undo = lib.addHook(
      (text, file) => {
        seen.push(path.extname(file));
        return text.replace("base", "handled");
      },
      { [kind]: exts, matcher: (f) => !f.includes("unmatched") },
    );
    try {
      for (const ext of exts) data.push(load("module.exports='base'", ext));
      for (const dir of ["node_modules/sub", "node_modules_other", "unmatched"])
        data.push(load("module.exports='base'", ".js", dir));
    } finally {
      undo();
      undo();
    }
    assert.deepEqual(seen, [...exts, ".js"]);
  }
  const events = [];
  const add = (name) =>
    lib.addHook(
      (text) => {
        events.push("compile " + name);
        return text.replace(/token[A-Z]*/, (word) => word + name);
      },
      {
        ignoreNodeModules: false,
        matcher: (f) => {
          events.push("match " + name);
          return path.isAbsolute(f);
        },
      },
    );
  const first = add("A"),
    second = add("B");
  try {
    data.push(load("module.exports='token'", ".js", "node_modules/test"));
  } finally {
    second();
    first();
  }
  assert.deepEqual(events, ["match B", "match A", "compile A", "compile B"]);
  assert.equal(data.at(-1), "tokenAB");
  return data;
}
function cleanup(lib) {
  const key = ".vp-dispose",
    previous = table[key];
  const a = lib.addHook((x) => x, { ext: key }),
    b = lib.addHook((x) => x, { ext: key });
  a();
  b();
  const outOfOrder = table[key] === previous;
  delete table[key];
  const dup = lib.addHook((x) => x, { extensions: [key, key] });
  dup();
  const unique = table[key] === previous;
  delete table[key];
  assert.throws(() => lib.addHook((x) => x, { exts: [key, 1] }));
  const atomic = table[key] === previous;
  delete table[key];
  return [outOfOrder, unique, atomic];
}
try {
  const expected = scenarios(control);
  assert.deepEqual(scenarios(subject), expected);
  assert.deepEqual(cleanup(control), [false, false, false]);
  assert.deepEqual(cleanup(subject), [true, true, true]);
  const before = registration(
    control,
    require("../babel-plugin-utils-conformance/node_modules/@babel/preset-typescript")
      .default,
  );
  assert.deepEqual(before, [
    ["transformed", 10],
    ["transformed", 10],
    "sentinel",
  ]);
  assert.deepEqual(
    registration(subject, candidate("vbabel-preset-typescript").default),
    before,
  );
  console.log(
    expected.length,
    "module loads, three cleanup regressions and Babel Register TS / TSX registration, replacement and revert passed",
  );
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
