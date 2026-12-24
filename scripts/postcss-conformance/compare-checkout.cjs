"use strict";
const { execFileSync } = require("node:child_process");
const path = require("node:path"),
  assert = require("node:assert/strict");
const [cwd, ref] = process.argv.slice(2);
if (!cwd || !/^[\da-f]{40}$/.test(ref))
  throw Error("Supply checkout and commit");
const git = (...args) =>
  execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 8000000 });
const sources = git("ls-tree", "-rz", "--name-only", ref, "--", "src")
  .split("\0")
  .filter((p) => p.endsWith(".css"));
assert.ok(sources.length);
const versions = [
  require("postcss"),
  require("postcss-current"),
  require("../../packages/vpostcss"),
];
let declarations = 0,
  urls = 0,
  total = 0;
for (const [i, p] of sources.entries()) {
  const css = git("show", ref + ":" + p);
  total += Buffer.byteLength(css);
  const run = (postcss) => {
    const observed = [];
    const plugin = {
      postcssPlugin: "collect",
      Once(tree) {
        tree.walkDecls((d) => {
          observed.push([
            d.prop,
            d.value,
            d.important === true,
            d.source.start.offset,
            d.source.end.offset,
          ]);
          if (/url\(/i.test(d.value))
            d.value = d.value.replace(/url\(/gi, "url(test-");
        });
      },
    };
    const result = postcss([plugin]).process(css, {
      from: path.resolve(cwd, p),
      map: { inline: false, annotation: false },
    });
    return { css: result.css, decls: observed, map: result.map.toJSON() };
  };
  const expected = run(versions[0]);
  declarations += expected.decls.length;
  urls += expected.decls.filter((t) => /url\(/i.test(t[1])).length;
  for (const other of versions.slice(1)) {
    try {
      const got = run(other);
      for (const k of ["css", "decls", "map"])
        if (!require("node:util").isDeepStrictEqual(got[k], expected[k])) {
          const index =
            k === "decls"
              ? expected.decls.findIndex(
                  (x, j) => JSON.stringify(x) !== JSON.stringify(got.decls[j]),
                )
              : -1;
          throw Error("Mismatch in " + k + " at index " + index);
        }
    } catch (e) {
      console.error(
        "Stylesheet",
        i,
        e.name,
        e.reason ? "syntax error " + e.line + " " + e.column : e.message,
      );
      process.exitCode = 1;
    }
  }
}
console.log({ files: sources.length, bytes: total, declarations, urls });
