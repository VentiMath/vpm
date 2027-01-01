"use strict";
const { test } = require("node:test"),
  a = require("node:assert/strict");
const pm = require("vpicomatch");
test("Vite selectors retain dot, case and ignore policy across calls", () => {
  const opts = { dot: true, nocase: true, ignore: "**/*.test.*" };
  const pick = pm(["src/**/*.{js,ts,tsx}", "icons/*.svg\\?react"], opts);
  opts.dot = false;
  a.ok(pick("src/.folder/score.TSX"));
  a.ok(!pick("src/score.test.ts"));
  a.ok(pick("icons/plus.svg?react"));
  a.ok(!pick("icons/plus.svg-react"));
  a.ok(!pm("**/*.tsx")("src/.folder/view.tsx"));
  a.ok(pm("**/*.tsx", { dot: true })("src/.folder/view.tsx"));
  a.ok(!pm("**/*.tsx")("src/.folder/view.tsx"));
  a.equal(pm([])("a.ts"), false);
});
test("group directories and literal escape syntax remain distinct", () => {
  a.ok(pm("src/app/\\(public\\)/**")("src/app/(public)/page.tsx"));
  a.ok(!pm("src/app/\\(public\\)/**")("src/app/public/page.tsx"));
  a.ok(pm("src/app/(public|demo)/**")("src/app/demo/page.tsx"));
  a.equal(pm.matchBase("src/components/x.ts", "*.ts"), true);
  a.equal(
    pm.isMatch("src\\components\\x.ts", "src/**/*.ts", { windows: true }),
    true,
  );
  a.ok(pm("**/node_modules/**")("lib/node_modules"));
  a.ok(pm("**/a/**/b/**")("x/a/a/y/b"));
});
test("bounded paths, typed input and long directory chains", () => {
  a.throws(() => pm(""));
  a.throws(() => pm("xx", { maxLength: 1 }), RangeError);
  a.throws(() => pm("*")(null), TypeError);
  a.ok(pm("src/**/a/**/score.ts")("src/" + "a/".repeat(7000) + "score.ts"));
  a.equal(
    pm("src/**/a/**/score.ts")("src/" + "a/".repeat(7000) + "other.ts"),
    false,
  );
});
test("scan exposes only unescaped directory boundaries", async () => {
  const esm = await import("vpicomatch");
  a.equal(esm.default, pm);
  a.deepEqual(esm.scan("/src/(public)/x.ts", { parts: true }).parts, [
    "",
    "src",
    "(public)",
    "x.ts",
  ]);
  const s = pm.scan("!./src/{a/b,c}/**/*.ts", { parts: true });
  a.equal(s.base, "src");
  a.equal(s.negated, true);
  a.equal(s.isGlobstar, true);
  a.deepEqual(s.parts, ["src", "{a/b,c}", "**", "*.ts"]);
});

test("grouped filename rules preserve ignore, case and path boundaries", () => {
  const rules = ["**/index.ts", "**/draft-*", "**/*.{jpg,png}", "**/.cache/**"];
  const pick = pm(rules, { dot: true, nocase: true, ignore: "**/skip/**" });
  for (const file of ["INDEX.ts", "a/draft-x", "x/y.PNG", ".cache", "x/.cache/a"]) {
    a.equal(pick(file), true, file);
    a.equal(pick("skip/" + file), false, file);
  }
  for (const file of ["not-index.ts", "x/.cache-v2/a", "x.jpg.ts", "x/draft/z"])
    a.equal(pick(file), false, file);
  a.equal(pm("**/*.{ts,tsx}")(".local/view.ts"), false);
  a.equal(pm("**/*.{ts,tsx}")("app/δ.ts"), true);
  a.equal(pm("**/*.{ts,tsx}", { windows: true })("src\\view.tsx"), true);
  a.equal(pm("**/*.{ts,tsx}", { nobrace: true })("src/view.ts"), false);
});
