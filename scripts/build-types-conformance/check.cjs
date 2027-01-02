"use strict";
const { fixture, run } = require("./fixture.cjs");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const pkg = process.argv[2];
fixture(pkg, ({ base, reference, tmp, prepare, tsc }) => {
  if (pkg === "vcsstype")
    require(path.join(base, "test/values.cjs"))({
      tmp,
      base,
      reference,
      tsc,
      run,
    });
  for (const [id, dir] of [
    ["upstream", reference],
    ["candidate", base],
  ]) {
    const compile = prepare(id, dir);
    for (const mode of ["Bundler", "NodeNext"]) {
      compile(mode);
      console.log(pkg, id, mode, "strict consumer passed");
    }
  }
  if (pkg === "vbun-types") {
    // Exercise the site's explicit libraries instead of inheriting ESNext.
    run(
      process.execPath,
      [
        tsc.path,
        "-p",
        "tsconfig.json",
        "--lib",
        "es2020,dom,dom.iterable,scripthost",
        "--skipLibCheck",
      ],
      path.join(tmp, "candidate"),
    );
    console.log(pkg, "site library selection passed");
  }
  if (pkg === "vthree-types") {
    for (const runtime of [process.execPath, "bun"]) {
      run(runtime, ["consumer-0.mts"], path.join(tmp, "candidate"));
      console.log(pkg, runtime, "Three.js geometry and picking passed");
    }
  }
  for (const client of ["npm", "bun"]) {
    const out = path.join(tmp, client);
    fs.mkdirSync(out);
    run(
      client,
      client === "npm"
        ? ["pack", "--ignore-scripts", "--pack-destination", out]
        : ["pm", "pack", "--destination", out, "--ignore-scripts"],
      base,
    );
    const tar = fs.readdirSync(out).find((name) => name.endsWith(".tgz"));
    assert(tar);
    const entries = run("tar", ["-tzf", tar], out)
      .trim()
      .split("\n")
      .map((f) => f.replace(/^package\//, ""))
      .sort();
    assert.deepEqual(entries, [
      "LICENSE",
      "PROVENANCE.json",
      "README.md",
      "index.d.ts",
      "package.json",
    ]);
    fs.writeFileSync(
      path.join(out, "package.json"),
      JSON.stringify({
        private: true,
        dependencies: { [pkg]: "file:./" + tar },
      }),
    );
    const modules = path.join(out, "node_modules");
    for (const frozen of [false, true]) {
      if (frozen) fs.rmSync(modules, { recursive: true, force: true });
      run(
        client,
        client === "npm"
          ? [
              frozen ? "ci" : "install",
              "--ignore-scripts",
              "--no-audit",
              "--no-fund",
              "--offline",
            ]
          : [
              "install",
              "--ignore-scripts",
              "--offline",
              ...(frozen ? ["--frozen-lockfile"] : []),
            ],
        out,
      );
      const dir = path.join(modules, pkg);
      assert.deepEqual(
        fs.readFileSync(path.join(dir, "index.d.ts")),
        fs.readFileSync(path.join(base, "index.d.ts")),
      );
      prepare(
        client + (frozen ? "Locked" : "Fresh"),
        dir,
        true,
      )(frozen ? "NodeNext" : "Bundler");
    }
    console.log(pkg, client, "fresh and frozen archive checks passed");
  }
});
