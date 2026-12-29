"use strict";
const { test } = require("node:test"),
  a = require("node:assert/strict");
const f = require("vrolldown-pluginutils");
test("both module forms expose the same hook constructors and records", async () => {
  for (const k of ["vrolldown-pluginutils", "vrolldown-pluginutils/filter"]) {
    const esm = await import(k);
    for (const name of Object.keys(f)) a.equal(esm[name], f[name]);
  }
  const re = /editor/i;
  a.deepEqual(f.exclude(f.id(re)), {
    kind: "exclude",
    expr: { kind: "id", params: { cleanUrl: false }, pattern: re },
  });
  a.deepEqual(f.and(f.moduleType("tsx")).args, [
    { kind: "moduleType", pattern: "tsx" },
  ]);
  a.throws(() => f.or());
  a.throws(() => f.and());
});
test("exact virtual IDs and prefixes are literal including special characters", () => {
  const id = "\0/@refresh+foo.[tsx]($)*?\\";
  a.ok(f.exactRegex(id).test(id));
  a.ok(!f.exactRegex(id).test(id + "?file"));
  a.ok(f.prefixRegex(id).test(id + "?file"));
  a.ok(f.wordRegex("a.b", "i").test(" A.B "));
  a.ok(!f.wordRegex("a.b").test(" axb "));
});
test("query expansion handles glob, class, literal dollar, parity and alternatives", () => {
  const patterns = Object.freeze([
    "*.js",
    /\.tsx?$/i,
    /^a$|^b$/,
    /[$]$/,
    /\$$/,
    /x\\$/,
    /node_modules/,
  ]);
  const result = f.makeIdFiltersToMatchWithQuery(patterns);
  a.equal(result[0], "*.js{?*,}");
  for (const [i, id] of [
    [1, "x.TSX"],
    [2, "a"],
    [2, "b"],
    [3, "$"],
    [4, "$"],
    [5, "x\\"],
  ]) {
    a.ok(result[i].test(id + "?import&lang.ts"));
    a.ok(result[i].test(id));
    a.ok(!result[i].test(id + ".css"));
  }
  a.equal(result[6].source, patterns[6].source);
  a.ok(!patterns[1].test("x.tsx?import"));
});
test("the first matching rule decides and inclusion changes the default", () => {
  const excluded = f.exclude(f.id(/generated/)),
    allowed = f.include(
      f.and(f.moduleType("tsx"), f.or(f.id("entry"), f.code("render"))),
    );
  a.equal(
    f.interpreter([allowed, excluded], "render()", "generated.tsx", "tsx"),
    true,
  );
  a.equal(
    f.interpreter([excluded, allowed], "render()", "generated.tsx", "tsx"),
    false,
  );
  a.equal(f.interpreter([excluded], "", "other"), true);
  a.equal(f.interpreter([allowed], "", "other", "tsx"), false);
  a.equal(f.interpreter([]), true);
  a.throws(() => f.exprInterpreter(f.code("hi")));
  a.equal(f.exprInterpreter(f.importerId(/x/)), false);
});
test("route matching uses only this request's path and query", () => {
  const rule = f.include(
    f.and(
      f.id(/\.tsx$/, { cleanUrl: true }),
      f.queries({ theme: "day sky", raw: false, edit: true }),
      f.not(f.importerId("other")),
    ),
  );
  a.ok(f.interpreter(rule, "", "a.tsx?theme=day+sky&edit#v"));
  a.ok(!f.interpreter(rule, "", "a.tsx?theme=day+sky&raw&edit"));
  a.ok(!f.exprInterpreter(f.query("x", ""), "", "path"));
  a.ok(f.exprInterpreter(f.query("x", ""), "", "path?x"));
});
test("global and sticky filters are stable across checks and retain caller state", () => {
  for (const re of [/file/g, /file/y]) {
    re.lastIndex = 2;
    Object.freeze(re);
    for (let n = 0; n < 4; n++) a.ok(f.exprInterpreter(f.id(re), "", "file"));
    a.equal(re.lastIndex, 2);
  }
});
test("exclude development-only plugins without reordering nested input", () => {
  const yes = { name: "yes", apply: (_config, env) => env.command === "build" },
    no = { name: "no", apply: "serve" },
    uncertain = {
      apply() {
        throw Error("missing project");
      },
    };
  a.deepEqual(
    f.filterVitePlugins([
      false,
      [[yes], null, no],
      { apply: () => false },
      uncertain,
    ]),
    [yes, uncertain],
  );
  let nested = yes;
  for (let i = 0; i < 12000; i++) nested = [nested];
  a.deepEqual(f.filterVitePlugins(nested), [yes]);
});
