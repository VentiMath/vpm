"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { brotliDecompressSync } = require("node:zlib");
const { fixture, measureOutput, commands } = require("./project.cjs");

module.exports = function compare({ root, api, bin, reference }) {
  const raw = brotliDecompressSync(
    fs.readFileSync(path.join(root, "recipes.br")),
  );
  assert.equal(
    createHash("sha256").update(raw).digest("hex"),
    require(path.join(root, "PROVENANCE.json")).data.templatesSha256,
  );
  const recipes = JSON.parse(raw);
  assert.equal(Object.keys(recipes).length, 809);
  const { imports } = require(path.join(root, "template.cjs"));
  for (const row of api.query("template").data) {
    const recipe = api.execute("template", [row.id]).data;
    assert.equal(recipe.type, row.type);
    assert.equal(recipe.source, recipes[row.id].source);
    imports(recipe.source);
  }
  const app = fixture();
  function invoke(program, args) {
    const child = spawnSync(process.execPath, [program, "--json", ...args], {
      cwd: app.cwd,
      timeout: 45000,
      encoding: "utf8",
      maxBuffer: 8 << 20,
    });
    assert.equal(
      child.status,
      0,
      args.join(" ") + " " + (child.stderr || child.stdout).slice(-400),
    );
    return JSON.parse(child.stdout);
  }
  function execute(command, args, opts) {
    return api.execute(command, args, { cwd: app.cwd, ...opts }).data;
  }
  try {
    for (const args of commands) {
      const inspect = (program) => {
        app.reset();
        const record = invoke(program, args);
        const sample = measureOutput(app, record);
        if (args[0] === "theme") {
          assert.equal(Object.keys(record.data.outputs).length, 5);
          for (const file of Object.values(record.data.outputs))
            assert(app.read(file).length > 0);
          // Use distinct filenames so the runtime cannot return a cached module.
          const name = program === reference ? "control" : "candidate";
          const file = app.file("out/" + name + ".js");
          fs.copyFileSync(app.file(record.data.outputs.js), file);
          const generated = require(file);
          assert(generated.themeIcons);
          assert.equal(generated.ventiTheme.icons, generated.themeIcons);
          sample.module = JSON.parse(JSON.stringify(generated.ventiTheme));
        }
        return sample;
      };
      const expected = inspect(reference);
      const actual = inspect(bin);
      assert.deepEqual(actual, expected, args.join(" "));
      if (args[0] === "upgrade") {
        assert.equal(actual.count, 2);
        assert.equal(actual.panel.length, 3);
        assert.equal(invoke(bin, args).data.filesChanged, 0);
      }
    }
    const check = [...commands[2], "--check"];
    assert.equal(invoke(bin, check).data.checked, true);
    app.write("out/theme.css", app.read("out/theme.css") + "/* stale */");
    assert.throws(
      () =>
        execute("theme", ["build", "demo.ts"], {
          out: "out/theme.css",
          check: true,
        }),
      { code: "ERR_THEME_STALE" },
    );
    assert.match(app.read("out/theme.css"), /stale/);
    app.write("out/venti.js", "// hand edited");
    assert.throws(
      () => execute("theme", ["build", "demo.ts"], { out: "out/theme.css" }),
      { code: "ERR_FILE_EXISTS" },
    );
    assert.match(app.read("out/theme.css"), /stale/);
    app.reset();
    const make = ["theme", "template", "theme.ts", "--name", "my-site"];
    assert.equal(invoke(bin, make).data.written, true);
    const result = invoke(bin, [
      "theme",
      "build",
      "theme.ts",
      "--out",
      "out/site.css",
    ]).data;
    assert.match(app.read(result.outputs.css), /--font-family-body: Geist,/);
    assert.match(app.read(result.outputs.css), /--spacing-2: 6px/);
    assert.equal(result.name, "my-site");
    app.write("demo.ts", "process.exit(9);\n" + app.read("demo.ts"));
    assert.throws(() => execute("theme", ["build", "demo.ts"]), {
      code: "ERR_THEME",
    });
    assert(!fs.existsSync(app.file("venti.css")));
    assert.equal(invoke(bin, ["theme", "add", "neutral"]).data.written, true);
    assert.equal(invoke(bin, ["theme", "use", "neutral"]).data.written, false);
    assert.equal(invoke(bin, ["theme", "list"]).data[0].default, true);
    assert.match(
      app.read("src/astryx-themes.js"),
      /@astryxdesign\/theme-neutral\/built/,
    );
    for (const name of ["table", "ButtonWithEndSlot"]) {
      const data = invoke(reference, ["template", name]).data;
      assert.deepEqual(invoke(bin, ["template", name]).data, data);
      const output = invoke(bin, ["template", name, "src"]).data;
      assert.equal(app.read("src/" + output.fileName), data.source);
    }
    console.log(
      "Verified four migrations, 809 parsed templates, TSX writes, Neutral registration and generated themes",
    );
  } finally {
    app.cleanup();
  }
};
