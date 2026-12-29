"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { createRequire } = require("node:module"),
  { spawnSync } = require("node:child_process");
const assert = require("node:assert/strict");
const controls = path.join(__dirname, "ast-control/node_modules");
function folder(pkg) {
  if (!process.env.VPM_LEAF_INSTALL)
    return path.resolve(__dirname, "../../packages", pkg);
  const req = createRequire(
    path.resolve(process.env.VPM_LEAF_INSTALL, "package.json"),
  );
  return path.dirname(req.resolve(pkg + "/package.json"));
}
function harness(side, run) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-transform-"));
  try {
    const modules = path.join(temp, "node_modules");
    fs.mkdirSync(modules);
    const req = createRequire(path.join(temp, "package.json"));
    function link(name, src) {
      fs.symlinkSync(src, path.join(modules, name), "dir");
    }
    function bind(as, name) {
      const src = folder(name),
        dest = path.join(modules, as);
      fs.mkdirSync(dest);
      for (const file of [
        "package.json",
        ...require(path.join(src, "package.json")).files,
      ]) {
        if (/\.(?:cjs|js|mjs|json)$/.test(file))
          fs.cpSync(path.join(src, file), path.join(dest, file));
      }
    }
    if (side === "upstream") {
      link("jscodeshift", path.join(controls, "jscodeshift"));
      link("recast", path.join(controls, "recast"));
    } else {
      if (side === "parser") {
        // Match the codemods' Babel 7 dynamic import contract while exercising
        // the unmodified transforms and the VPM source printer end to end.
        fs.mkdirSync(path.join(modules, "@babel"));
        link("vbabel-parser", folder("vbabel-parser"));
        fs.writeFileSync(path.join(modules, "@babel/parser.js"),
          'exports.parse=(source,opts)=>require("vbabel-parser").parse(source,{...opts,createImportExpressions:false});');
      } else link("@babel", path.join(controls, "@babel"));
      link("vast-types", folder("vast-types"));
      if (side === "recast") {
        for (const name of Object.keys(
          require(path.join(controls, "jscodeshift/package.json")).dependencies,
        )) {
          if (name.startsWith("@babel/") || name === "recast") continue;
          link(name, path.join(controls, name));
        }
        bind("recast", "vrecast");
        fs.cpSync(
          path.join(controls, "jscodeshift"),
          path.join(modules, "jscodeshift"),
          { recursive: true },
        );
      } else {
        bind("vrecast", "vrecast");
        bind("jscodeshift", "vjscodeshift");
      }
      assert.throws(() => req.resolve("esprima"), /Cannot find|not found/);
      assert.equal(
        req("jscodeshift").types.NodePath,
        req("vast-types").NodePath,
      );
    }
    return run(req, temp);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
function suite(side) {
  return harness(side, (_, dir) => {
    const modules = path.join(dir, "node_modules");
    fs.symlinkSync(
      path.join(controls, "@clack"),
      path.join(modules, "@clack"),
      "dir",
    );
    fs.cpSync(
      path.join(controls, "@astryxdesign/cli/src"),
      path.join(dir, "src"),
      { recursive: true },
    );
    fs.mkdirSync(path.join(modules, "vitest"));
    fs.writeFileSync(
      path.join(modules, "vitest/index.js"),
      'export * from "bun:test";',
    );
    // Observe every printed program, including results for which the CLI
    // assertions only inspect a substring. Leave the test inputs unchanged.
    fs.writeFileSync(
      path.join(dir, "capture.cjs"),
      `
 const rc=require("${side === "shift" || side === "parser" ? "vrecast" : "recast"}");
 const print=rc.print;
 rc.print=function(...args){
   const out=print(...args);
   require("node:fs").appendFileSync("printed.jsonl",JSON.stringify(out.code)+"\\n");
   return out;
 };`,
    );
    const result = spawnSync(
      "bun",
      ["test", "--preload", "./capture.cjs", "./src/codemods/"],
      {
        cwd: dir,
        encoding: "utf8",
        timeout: 90000,
        maxBuffer: 8 * 1024 * 1024,
      },
    );
    if (result.status !== 0) {
      console.error(result.stdout, result.stderr);
      throw Error("codemod suite failed: " + side);
    }
    assert.match(result.stderr, /\b491 pass\b/);
    console.log(side, result.stderr.split("\n").slice(-6).join(" "));
    return fs
      .readFileSync(path.join(dir, "printed.jsonl"), "utf8")
      .trim()
      .split("\n")
      .map((s) => JSON.parse(s));
  });
}
if (require.main === module) suite(process.argv[2]);
module.exports = { harness, suite, controls };

// Every printed result must reparse. Compare programs without source
// locations and formatting, allowing only the documented directive fix.
function compare(side) {
  const parser = require(path.join(controls, "@babel/parser"));
  const ignore = new Set([
    "start",
    "end",
    "loc",
    "comments",
    "leadingComments",
    "trailingComments",
    "innerComments",
    "extra",
    "errors",
  ]);
  function shape(text) {
    const file = parser.parse(text, {
      sourceType: "unambiguous",
      allowReturnOutsideFunction: true,
      plugins: ["jsx", "typescript", "decorators-legacy"],
    });
    return JSON.stringify(file.program, (k, v) =>
      ignore.has(k) ? undefined : v,
    );
  }
  const reference = suite("upstream"),
    actual = suite(side);
  assert.equal(actual.length, 345);
  assert.equal(reference.length, actual.length);
  let identical = 0,
    fixes = 0;
  for (let i = 0; i < actual.length; i++) {
    const a = shape(actual[i]),
      b = shape(reference[i]);
    if (reference[i] === actual[i]) identical++;
    if (a !== b) {
      assert.match(reference[i], /^'use client';;/);
      assert.doesNotMatch(actual[i], /^'use client';;/);
      assert.equal(
        a,
        shape(reference[i].replace(/^'use client';;/, "'use client';")),
      );
      fixes++;
    }
  }
  assert.equal(fixes, 1);
  console.log(
    actual.length,
    "printed programs reparsed,",
    identical,
    "byte-identical, one extra empty statement removed",
  );
}
module.exports.compare = compare;
