"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

require("../styleq-conformance/archives.cjs")(
  ["vstyleq", "vstylex"],
  ({ tmp, dependencies, run }) => {
    // Reproduce Astryx's peer edge separately from the direct-name installs.
    // A second top-level vstylex dependency would install a duplicate copy.
    const peer = "@stylexjs/stylex";
    const range = require("./node_modules/@astryxdesign/core/package.json")
      .peerDependencies[peer];
    assert.ok(range);
    const library = path.join(tmp, "library"),
      app = path.join(tmp, "site");
    fs.mkdirSync(library);
    fs.mkdirSync(app);
    function manifest(dir, value) {
      fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify(value));
    }
    manifest(library, {
      name: "compiled-panel",
      version: "1.0.0",
      peerDependencies: { [peer]: range },
    });
    fs.writeFileSync(
      path.join(library, "index.js"),
      'module.exports = require("@stylexjs/stylex").props;',
    );
    const archive = run(tmp, "npm", [
      "pack",
      "--ignore-scripts",
      "--offline",
      "--silent",
      library,
    ]).trim();
    manifest(app, {
      private: true,
      dependencies: { "compiled-panel": "file:../" + archive },
      overrides: {
        [peer]: dependencies.vstylex,
        vstyleq: dependencies.vstyleq,
      },
    });
    const flags = ["install", "--ignore-scripts", "--offline"];
    run(app, "bun", flags);
    const lock = fs.readFileSync(path.join(app, "bun.lock"), "utf8");
    fs.rmSync(path.join(app, "node_modules"), { recursive: true });
    run(app, "bun", [...flags, "--frozen-lockfile"]);
    assert.equal(fs.readFileSync(path.join(app, "bun.lock"), "utf8"), lock);
    run(app, "bun", [
      "-e",
      `
    const assert = require('node:assert/strict');
    const packages=Bun.JSONC.parse(await Bun.file("bun.lock").text()).packages;
    const names = Object.values(packages).map(([record])=>record.slice(0, record.indexOf("@",1)));
    assert.deepEqual(names.sort(), ["compiled-panel","vstyleq","vstylex"]);
    assert.equal(require("@stylexjs/stylex/package.json").name, "vstylex");
    const props = require("compiled-panel");
    assert.equal(props,require("@stylexjs/stylex").props);
    assert.deepEqual(props([{$$css:true,gap:"s"},[{$$css:true,gap:"l"},{"--panelGap":0}]]),{className:"l",style:{"--panelGap":0}});
  `,
    ]);
    console.log(
      "Bun resolved one vstylex and one vstyleq through the compiled component peer.",
    );
  },
);
