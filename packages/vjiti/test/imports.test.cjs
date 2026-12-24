"use strict";
const { test } = require("node:test"),
  a = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { pathToFileURL } = require("node:url"),
  { createRequire } = require("node:module");
const { createJiti } = require("vjiti");
function project(t, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vjiti-"));
  const write = (name, source) => {
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, source);
    return file;
  };
  write("package.json", '{"type":"module"}');
  const id = pathToFileURL(path.join(dir, "tool.mjs"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return {
    dir,
    id,
    write,
    loader: createJiti(id.href, {
      fsCache: false,
      moduleCache: false,
      jsx: true,
      ...extra,
    }),
  };
}
test("named and default themes resolve relative to the requesting CLI", async (t) => {
  const { loader, write } = project(t);
  const file = write(
    "theme.ts",
    "export const theme={name:'ice',tokens:{size:4}} as const",
  );
  const expected = { name: "ice", tokens: { size: 4 } };
  a.deepEqual(
    (await loader.import("./theme", { default: true })).theme,
    expected,
  );
  a.equal(loader.resolve("./theme"), file);
  a.equal(loader.esmResolve("./theme"), pathToFileURL(file).href);
  const path = write(
    "theme #2.ts",
    "export default {name:'ice',tokens:{size:4}} satisfies {name:string,tokens:object}",
  );
  a.deepEqual(
    await loader.import(pathToFileURL(path).href, { default: true }),
    expected,
  );
});
test("edits to an extensionless child are seen without changing its parent", async (t) => {
  const { loader, write } = project(t);
  write("config.ts", 'import {ink} from "./palette";export default {ink}');
  for (const ink of ["red", "tan", "sky"]) {
    write("palette.ts", "export const ink:string=" + JSON.stringify(ink));
    a.deepEqual(await loader.import("./config.ts", { default: true }), { ink });
  }
});
test("fresh entry imports respect edits to JS, TypeScript and CommonJS", async (t) => {
  const { loader, write } = project(t);
  for (const ext of ["ts", "js", "mjs", "cjs"]) {
    for (const n of [1, 2]) {
      const file = write(
        "module-" + ext + "." + ext,
        (ext === "cjs" ? "module.exports=" : "export default ") + n,
      );
      a.equal(await loader.import(file, { default: true }), n, ext + " " + n);
    }
  }
});
test("temporary CommonJS execution restores a prior user cache entry", async (t) => {
  const { loader, write, id } = project(t);
  const f = write("other.cjs", "module.exports={value:1}"),
    local = createRequire(id),
    old = local(f);
  write("other.cjs", "module.exports={value:2}");
  a.equal((await loader.import(f, { default: true })).value, 2);
  a.equal(local(f), old);
});
test("cache-enabled callers share one evaluation and can request the namespace", async (t) => {
  const { loader, write } = project(t, { moduleCache: true });
  write("theme.mts", "export const name='blue';export default {a:1}");
  const [a1, a2] = await Promise.all([
    loader.import("./theme.mts", { default: true }),
    loader.import("./theme.mts", { default: true }),
  ]);
  a.equal(a1, a2);
  const ns = await loader.import("./theme.mts");
  a.equal(ns.name, "blue");
  a.equal(ns.a, 1);
  a.equal(ns.default, a1);
});
test("failed imports do not defeat retries or hide original failures", async (t) => {
  const { loader, write } = project(t);
  a.equal(loader.resolve("./missing", { try: true }), undefined);
  await a.rejects(loader.import("./missing"));
  write("broken.ts", 'throw new Error("theme failed");export default 1');
  await a.rejects(loader.import("./broken.ts", { try: true }), /theme failed/);
  write("broken.ts", "export default 2");
  a.equal(await loader.import("./broken.ts", { default: true }), 2);
});
test("only the requesting project resolves its extensionless imports", async (t) => {
  const a1 = project(t),
    a2 = project(t);
  for (const [n, p] of [a1, a2].entries()) {
    p.write("token.ts", "export default " + n);
    p.write("theme.ts", "import value from './token'; export default value");
  }
  a.deepEqual(
    await Promise.all(
      [a1, a2].map((p) => p.loader.import("./theme.ts", { default: true })),
    ),
    [0, 1],
  );
  if (!process.versions.bun) {
    const unowned = a1.write(
      "outside.mjs",
      "import value from './token'; export default value",
    );
    await a.rejects(import(pathToFileURL(unowned).href), {
      code: "ERR_MODULE_NOT_FOUND",
    });
  }
});
test("icon registry handles a component spread and leaves JSX-looking strings intact", async (t) => {
  const { loader, write } = project(t);
  write(
    "node_modules/react/package.json",
    '{"name":"react","type":"commonjs","main":"index.js"}',
  );
  write(
    "node_modules/react/index.js",
    "exports.createElement=(type,props)=>({type,props})",
  );
  for (const name of ["jsx-runtime", "jsx-dev-runtime"])
    write(
      "node_modules/react/" + name + ".js",
      "exports.jsx = exports.jsxs = exports.jsxDEV = require('./index.js').createElement",
    );
  write(
    "icons.tsx",
    'import React from "react"; const Box="box"; const props = {size:"1em"} as const; export const icons:Record<string,unknown>={home:<Box {...props} />}; export const text="<Box {...props} />"',
  );
  write("theme.ts", "export {icons,text} from './icons'");
  const v = await loader.import("./theme.ts");
  a.deepEqual(v.icons.home, { type: "box", props: { size: "1em" } });
  a.equal(v.text, "<Box {...props} />");
});
test("async plugin output, JSON and builtins", async (t) => {
  const { loader, write } = project(t);
  write(
    "plugin.mjs",
    "export default await Promise.resolve((size)=>({size}));",
  );
  const plugin = await loader.import("./plugin.mjs");
  a.deepEqual(plugin("12px"), { size: "12px" });
  a.equal(typeof plugin.default, "function");
  const json = write("space.json", '{"seven":7}');
  a.deepEqual(await loader.import(json, { default: true }), { seven: 7 });
  a.equal((await loader.import("node:path")).sep, path.sep);
  a.equal((await import("vjiti")).createJiti, createJiti);
});

test("a .js file added next to .ts never silently executes the wrong module", async (t) => {
  const { loader, write } = project(t);
  await loader.import(write("choice.ts", "export default 1"));
  const file = write("choice.js", "export default 2");
  if (
    process.versions.bun &&
    require.resolve(fs.realpathSync.native(file)).endsWith(".ts")
  ) {
    await a.rejects(loader.import(file), /different file/);
  } else a.equal(await loader.import(file, { default: true }), 2);
});
