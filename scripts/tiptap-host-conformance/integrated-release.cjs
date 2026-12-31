"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { pm } = require("./closure.cjs");
const installed = require("./installed.cjs");

const config = {
  names: ["vtiptap-react", "vtiptap-core", ...pm],
  direct: ["vtiptap-react", "vtiptap-pm"],
  fixture: "tiptap-host",
  overrides: { "@tiptap/pm": "vtiptap-pm", "@tiptap/core": "vtiptap-core" },
};
const kit =
  "https://github.com/VentiMath/vpm/releases/download/vtiptap-starter-kit-3.35.3-r2/vtiptap-starter-kit-3.35.3.tgz";
const sha = (file) =>
  createHash("sha256").update(fs.readFileSync(file)).digest("hex");

// Bun fetches nested URLs before applying overrides. For the unpublished
// trial only, use local pins in place of those URLs and check every file.
function stage(dir, manifest, local, run) {
  const staged = new Map();
  const pins = { ...local };
  for (const item of manifest.packages) {
    if (!Object.keys(item.dependencies).length) continue;
    const src = path.join(dir, "stage", item.name);
    fs.mkdirSync(src, { recursive: true });
    run(
      "tar",
      ["-xzf", local[item.name].slice(5), "-C", src, "--strip-components=1"],
      dir,
    );
    const file = path.join(src, "package.json");
    assert.equal(sha(file), item.packageJsonSHA256);
    const meta = JSON.parse(fs.readFileSync(file));
    assert.deepEqual(meta.dependencies, item.dependencies);
    for (const name of Object.keys(meta.dependencies)) {
      const peer = manifest.packages.find((p) => p.name === name);
      assert.equal(meta.dependencies[name], peer.url);
      meta.dependencies[name] = peer.version;
    }
    fs.writeFileSync(file, JSON.stringify(meta, null, 2) + "\n");
    staged.set(item.name, sha(file));
    run(
      "bun",
      ["pm", "pack", "--ignore-scripts", "--destination", dir, "--quiet"],
      src,
    );
    pins[item.name] = "file:" + path.join(dir, item.asset);
  }
  return { staged, pins };
}

function check({ dir, manager, manifest, consumer, local, published, run }) {
  const npm = manager === "npm";
  const { staged, pins } =
    !published && !npm
      ? stage(dir, manifest, local, run)
      : { staged: new Map(), pins: local };
  const dependencies = {
    ...consumer.dependencies,
    "vtiptap-starter-kit": kit,
    react: "19.3.1",
    "react-dom": "19.3.1",
    "@types/react": "19.3.0",
    "@types/react-dom": "19.3.0",
  };
  const overrides = {};
  if (!published) {
    for (const [key, url] of Object.entries(pins)) {
      if (key === "vtiptap-core") continue;
      dependencies[key] = url;
      if (!config.direct.includes(key)) overrides[key] = url;
    }
  }
  for (const [key, name] of Object.entries(config.overrides))
    (npm ? dependencies : overrides)[key] = published
      ? consumer.overrides[key]
      : pins[name];
  fs.writeFileSync(
    path.join(dir, "package.json"),
    JSON.stringify({ private: true, dependencies, overrides }),
  );
  const modules = path.join(dir, "node_modules");
  const lock = path.join(dir, npm ? "package-lock.json" : "bun.lock");
  let first;
  for (const frozen of [false, true]) {
    if (frozen) fs.rmSync(modules, { recursive: true, force: true });
    run(
      manager,
      [
        npm && frozen ? "ci" : "install",
        "--ignore-scripts",
        ...(npm
          ? ["--no-audit", "--no-fund"]
          : frozen
            ? ["--frozen-lockfile"]
            : []),
      ],
      dir,
    );
    const text = fs.readFileSync(lock, "utf8");
    if (frozen) assert.equal(text, first);
    first = text;
    assert.doesNotMatch(
      text,
      /"(?:[^"]*\/)?(?:prosemirror-[\w-]+|orderedmap|rope-sequence|w3c-keyname)(?:@|")/,
    );
    assert.ok(!fs.existsSync(path.join(modules, "vtiptap-core")));
    for (const p of manifest.packages) {
      const names =
        p.name === "vtiptap-core"
          ? ["@tiptap/core"]
          : p.name === "vtiptap-pm"
            ? [p.name, "@tiptap/pm"]
            : [p.name];
      for (const name of names) {
        for (const [file, sum] of Object.entries({
          ...p.sourceFiles,
          "package.json": staged.get(p.name) ?? p.packageJsonSHA256,
        }))
          assert.equal(
            sha(path.join(modules, name, file)),
            sum,
            name + "/" + file,
          );
      }
    }
  }
  installed.setup(dir);
  installed.check(dir, (cmd, args, cwd) =>
    run(cmd, args, cwd, { VPM_TIPTAP_PACKED: "1" }),
  );
  for (const file of ["pm-browser.cjs", "react-browser.cjs"])
    process.stdout.write(
      run("node", [path.join(__dirname, file)], dir, {
        VPM_EDITOR_INSTALL: dir,
        VPM_EDITABLE: "1",
        VPM_EDITING: "1",
      }),
    );
  console.log(
    manager,
    published
      ? "public"
      : staged.size
        ? "staged dependency locations"
        : "local",
    "16 packages, frozen lock, types, shared editor and Chrome passed",
  );
}
module.exports = { config, check };
