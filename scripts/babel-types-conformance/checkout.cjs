"use strict";
// Read committed blobs as text. Never load the checkout's plugins or config.
const assert = require("node:assert/strict"),
  { execFileSync } = require("node:child_process"),
  { isolated } = require("./isolated.cjs");
const [repo, rev] = process.argv.slice(2);
assert.ok(repo && /^[a-f0-9]{40}$/.test(rev));
const git = (args, input) =>
  execFileSync("git", args, { cwd: repo, input, maxBuffer: 96 * 1024 * 1024 });
const items = git(["ls-tree", "-r", "-z", rev, "--", "src"])
  .toString()
  .split("\0")
  .filter((row) => row.startsWith("100") && /\.[jt]sx?$/.test(row))
  .map((row) => [row.split(/\s+/)[2], row.split(".").at(-1)]);
const buf = git(
  ["cat-file", "--batch"],
  items.map(([sha]) => sha + "\n").join(""),
);
function transform(req) {
  const babel = req("@babel/core"),
    refresh = req("react-refresh/babel");
  assert.equal(babel.types, req("@babel/types"));
  return (source, ext) =>
    babel.transformSync(source, {
      configFile: false,
      babelrc: false,
      filename: "fixture." + ext,
      envName: "development",
      parserOpts: {
        plugins: [
          "jsx",
          "importAttributes",
          ...(ext.startsWith("t") ? ["typescript"] : []),
        ],
      },
      plugins: [refresh],
    }).code;
}
const useTemplates = process.argv.includes("--templates");
function checkout(compare) {
  if (!useTemplates)
    return isolated(
      { types: "vbabel-types", "helper-globals": "vbabel-helper-globals" },
      (load) => compare(load, require),
    );
  const { host } = require("./template-host.cjs");
  return host(false, (original) =>
    host(true, (substitute) => compare(substitute, original), undefined, true),
  );
}
checkout((req, referenceHost) => {
  const stats = {
      files: items.length,
      jsx: 0,
      matched: 0,
      registrations: 0,
      signatures: 0,
      failed: 0,
      mismatch: 0,
    },
    before = transform(referenceHost),
    after = transform(req);
  const up = require("@babel/types"),
    b = req("@babel/types"),
    parser = require("@babel/parser");
  stats.nodes = 0;
  stats.issues = {};
  stats.kinds = new Set();
  let pos = 0;
  for (const [i, [sha, ext]] of items.entries()) {
    const nl = buf.indexOf(10, pos);
    assert.equal(buf.toString("utf8", pos, nl).split(" ")[0], sha);
    const length = Number(buf.toString("utf8", pos, nl).split(" ").at(-1));
    const source = buf.toString("utf8", nl + 1, nl + 1 + length);
    pos = nl + length + 2;
    if (ext.endsWith("x")) stats.jsx++;
    try {
      const tree = parser.parse(source, {
        sourceType: "module",
        plugins: ["jsx", "typescript", "importAttributes"],
      });
      const stack = [];
      function issue(msg) {
        stats.issues[msg] = (stats.issues[msg] || 0) + 1;
      }
      up.traverse(tree, {
        enter(n) {
          stack.push(n);
          stats.nodes++;
          stats.kinds.add(n.type);
          const p = stack.at(-2),
            g = stack.at(-3);
          if (p && (up.isIdentifier(n) || up.isJSXIdentifier(n)))
            for (const m of ["isReferenced", "isBinding"])
              if (!!up[m](n, p, g) !== !!b[m](n, p, g))
                issue([m, n.type, p.type, g?.type].join("/"));
          if (!!up.isScope(n, p) !== !!b.isScope(n, p))
            issue("scope/" + n.type + "/" + p?.type);
          const args = up.BUILDER_KEYS[n.type].map((k) => n[k]);
          let ref, own;
          try {
            ref = up[n.type](...args);
          } catch {}
          try {
            own = b[n.type](...args);
          } catch {}
          if (!ref !== !own) issue("builder/" + n.type + "/" + !!ref);
          if (
            ref &&
            own &&
            Object.keys(ref).some(
              (k) =>
                ref[k] !== own[k] &&
                !(
                  Array.isArray(own[k]) &&
                  Array.isArray(ref[k]) &&
                  ref[k].length === own[k].length
                ),
            )
          )
            issue("field/" + n.type);
        },
        exit() {
          stack.pop();
        },
      });
      const reference = before(source, ext),
        actual = after(source, ext);
      stats.registrations += reference.split("$RefreshReg$(").length - 1;
      stats.signatures += reference.split("$RefreshSig$(").length - 1;
      if (reference === actual) stats.matched++;
      else if (stats.mismatch++ < 6)
        console.log("output difference at index", i);
    } catch (e) {
      if (stats.failed++ < 6)
        console.log(
          "failed",
          i,
          e.code,
          e.name,
          e.stack
            .split("\n")
            .filter((x) => x.includes("vbabel-types"))
            .slice(0, 2),
        );
    }
  }
  stats.kinds = stats.kinds.size;
  console.log(stats);
  assert.deepEqual(stats.issues, {});
  assert.ok(stats.files > 0 && stats.files === stats.matched);
});
