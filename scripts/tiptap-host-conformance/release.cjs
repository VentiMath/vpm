"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const config = {
  names: [
    "vtiptap-react",
    "vtiptap-pm",
    "vprosemirror-dropcursor",
    "vprosemirror-gapcursor",
  ],
  direct: ["vtiptap-react", "vtiptap-pm"],
  fixture: "tiptap-host",
  peers: { "@tiptap/core": "3.35.3" },
  externalPins: {
    "prosemirror-commands": "1.7.3",
    "prosemirror-history": "1.5.3",
    "prosemirror-keymap": "1.2.3",
    "prosemirror-model": "1.26.0",
    "prosemirror-schema-list": "1.6.1",
    "prosemirror-state": "1.4.4",
    "prosemirror-tables": "1.8.5",
    "prosemirror-transform": "1.14.0",
    "prosemirror-view": "1.46.0",
  },
  overrides: { "@tiptap/pm": "vtiptap-pm" },
};
const kit =
  "https://github.com/VentiMath/vpm/releases/download/vtiptap-starter-kit-3.35.3-r2/vtiptap-starter-kit-3.35.3.tgz";

// Bun follows nested tarball URLs even with overrides. Before publication,
// stage just the PM manifest with the cursor versions and let Bun bind those
// names to local archives. All other files retain their original checksums.
function stagePM(dir, manifest, local, run) {
  const pm = manifest.packages.find((item) => item.name === "vtiptap-pm");
  const temp = path.join(dir, "stage");
  fs.mkdirSync(temp);
  run(
    "tar",
    ["-xzf", local[pm.name].slice(5), "-C", temp, "--strip-components=1"],
    dir,
  );
  const meta = JSON.parse(fs.readFileSync(temp + "/package.json"));
  for (const cursor of manifest.packages.slice(2)) {
    assert.equal(meta.dependencies[cursor.name], cursor.url);
    meta.dependencies[cursor.name] = cursor.version;
  }
  fs.writeFileSync(
    temp + "/package.json",
    JSON.stringify(meta, null, 2) + "\n",
  );
  run(
    "bun",
    ["pm", "pack", "--ignore-scripts", "--destination", dir, "--quiet"],
    temp,
  );
  return { url: "file:" + path.join(dir, pm.asset), meta };
}

function inspect(dir, manifest, staged) {
  const modules = path.join(dir, "node_modules");
  for (const item of manifest.packages) {
    for (const name of item.name === "vtiptap-pm"
      ? [item.name, "@tiptap/pm"]
      : [item.name]) {
      for (const [key, sha] of Object.entries({
        ...item.sourceFiles,
        "package.json": item.packageJsonSHA256,
      })) {
        const bytes = fs.readFileSync(path.join(modules, name, key));
        if (staged && item.name === "vtiptap-pm" && key === "package.json") {
          assert.deepEqual(JSON.parse(bytes), staged.meta);
          continue;
        }
        assert.equal(
          createHash("sha256").update(bytes).digest("hex"),
          sha,
          name + "/" + key,
        );
      }
    }
  }
  for (const name of ["dropcursor", "gapcursor", "inputrules", "changeset"]) {
    assert(!fs.existsSync(path.join(modules, "prosemirror-" + name)));
  }
  for (const [name, version] of Object.entries(config.externalPins)) {
    assert.equal(
      JSON.parse(fs.readFileSync(path.join(modules, name, "package.json")))
        .version,
      version,
    );
  }
}

function check({ dir, manager, manifest, consumer, local, published, run }) {
  const npm = manager === "npm";
  const dependencies = {
    ...consumer.dependencies,
    "vtiptap-starter-kit": kit,
    react: "19.3.1",
    "react-dom": "19.3.1",
    "@types/react": "19.3.0",
    "@types/react-dom": "19.3.0",
  };
  if (!published) Object.assign(dependencies, local);
  const staged = !npm && !published && stagePM(dir, manifest, local, run);
  if (staged) dependencies["vtiptap-pm"] = staged.url;
  const pm = dependencies["vtiptap-pm"];
  const overrides = npm ? {} : { ...consumer.overrides };
  if (npm) dependencies["@tiptap/pm"] = pm;
  else if (!published) overrides["@tiptap/pm"] = pm;
  if (!published) {
    for (const name of config.names.slice(2)) overrides[name] = local[name];
  }
  fs.writeFileSync(
    dir + "/package.json",
    JSON.stringify({ private: true, dependencies, overrides }),
  );
  const lock = dir + (npm ? "/package-lock.json" : "/bun.lock");
  const common = [
    "--ignore-scripts",
    ...(npm ? ["--no-audit", "--no-fund"] : []),
  ];
  run(manager, ["install", ...common], dir);
  inspect(dir, manifest, staged);
  const original = fs.readFileSync(lock);
  fs.rmSync(dir + "/node_modules", { recursive: true });
  run(
    manager,
    npm ? ["ci", ...common] : ["install", "--frozen-lockfile", ...common],
    dir,
  );
  assert.deepEqual(fs.readFileSync(lock), original);
  inspect(dir, manifest, staged);
  const env = { VPM_TIPTAP_PACKED: "1", VPM_RELEASED_PM: "1" };
  const installed = require("./installed.cjs");
  installed.setup(dir);
  installed.check(dir, (cmd, args, cwd) => run(cmd, args, cwd, env));
  for (const file of ["pm-browser.cjs", "react-browser.cjs"]) {
    process.stdout.write(
      run("node", [path.join(__dirname, file)], dir, {
        VPM_EDITOR_INSTALL: dir,
      }),
    );
  }
  console.log(
    manager,
    staged ? "staged PM manifest" : "exact host bytes",
    "locked install, shared PM, types and editor browser checks passed",
  );
}
module.exports = { config, check };
