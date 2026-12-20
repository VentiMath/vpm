"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { root, clean, compile, compiler } = require("../platform-types.cjs");

const name = (id) => "vfirebase-" + id;
const pkg = (id) => path.join(root, "packages", name(id));
const control = (id, current = false) =>
  path.join(
    __dirname,
    current ? "current" : "",
    "node_modules",
    "@firebase",
    id,
  );
function inputs(id, upstream) {
  const source = fs.readFileSync(path.join(pkg(id), "test/types.ts"), "utf8");
  return upstream ? source.replaceAll("vfirebase-", "@firebase/") : source;
}

function verify(dir, id, upstream, label) {
  const source = inputs(id, upstream);
  for (const [module, resolution] of [
    ["NodeNext", "NodeNext"],
    ["ESNext", "Bundler"],
  ]) {
    const files = ["cts", "mts"].map((ext) => {
      const file = path.join(dir, "consumer." + ext);
      // The npm package has no exports map for its private subpath.
      const legacy =
        upstream &&
        resolution === "NodeNext" &&
        ext === "mts" &&
        id === "app-types";
      fs.writeFileSync(
        file,
        legacy
          ? source.replace(
              '"@firebase/app-types/private"',
              '"@firebase/app-types/private.js"',
            ) +
              '\n// @ts-expect-error upstream lacks an extensionless ESM subpath\nimport type { FirebaseService as Bare } from "@firebase/app-types/private";'
          : source,
      );
      return file;
    });
    if (!upstream) {
      const extra = path.join(dir, "vpm-only.ts");
      fs.copyFileSync(path.join(pkg(id), "test/extra.ts"), extra);
      files.push(extra);
    }
    const result = compile({
      files,
      compilerOptions: {
        target: "ES2022",
        lib: ["ES2022", "DOM", "DOM.Iterable"],
        module,
        moduleResolution: resolution,
        strict: true,
        noEmit: true,
        skipLibCheck: false,
        types: [],
      },
    });
    clean(result);
    const paths = result.files.map((f) => f.replaceAll("\\", "/"));
    const prefix = upstream ? "@firebase/" : "vfirebase-";
    // Both Firestore controls type the app as any and load no app module.
    // VPM checks that edge too, using the same client as the other services.
    const expected =
      upstream && id === "firestore-types" ? [id] : [id, "app-types"];
    for (const entry of new Set(expected)) {
      assert.ok(
        paths.some((f) => f.endsWith("/" + prefix + entry + "/index.d.ts")),
        "missing " + entry,
      );
    }
    if (!upstream) {
      assert.ok(
        paths.every((f) => !f.includes("/@firebase/")),
        "unexpected npm Firebase declarations",
      );
      assert.ok(
        paths.some((f) => f.includes("/node_modules/" + name(id) + "/")),
        "must read the installed declarations",
      );
    }
  }
  console.log(
    label +
      " " +
      name(id) +
      " passed strict ESM and CommonJS checks in NodeNext and Bundler mode",
  );
}
function check(id) {
  const suite = ["app-types", "auth-types", "storage-types", "firestore-types"];
  assert.ok(suite.includes(id));
  // Install the declarations in dependency order. The SDK check must load
  // each installed service from the same consumer, without npm fallbacks.
  const selected = suite.slice(0, suite.indexOf(id) + 1);
  const work = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "vpm-firebase-declarations-")),
  );
  const run = (cwd, cmd, args) =>
    execFileSync(cmd, args, {
      cwd,
      timeout: 60000,
      encoding: "utf8",
      env: {
        ...process.env,
        npm_config_cache: path.join(work, "npm-cache"),
        BUN_INSTALL_CACHE_DIR: path.join(work, "bun-cache"),
      },
    });
  try {
    const provenance = require(path.join(pkg(id), "PROVENANCE.json"));
    for (const current of [false, true]) {
      const dir = path.join(work, current ? "current" : "site");
      fs.mkdirSync(dir);
      const version = require(
        path.join(control(id, current), "package.json"),
      ).version;
      assert.equal(
        version,
        (current ? provenance.upstream : provenance.comparison).version,
      );
      fs.symlinkSync(
        path.resolve(control(id, current), "../.."),
        path.join(dir, "node_modules"),
        "junction",
      );
      verify(dir, id, true, "@firebase/" + id + " " + version);
    }
    if (selected.length > 1) require("./sdk-types.cjs")();
    const dependencies = {};
    for (const key of selected) {
      const manifest = require(path.join(pkg(key), "package.json"));
      run(pkg(key), "bun", [
        "pm",
        "pack",
        "--ignore-scripts",
        "--destination",
        work,
        "--quiet",
      ]);
      const filename = manifest.name + "-" + manifest.version + ".tgz";
      const members = run(work, "tar", ["-tzf", filename])
        .trim()
        .split("\n")
        .sort();
      assert.deepEqual(
        members,
        ["LICENSE", "README.md", "package.json", ...manifest.files]
          .map((x) => "package/" + x)
          .sort(),
      );
      const packed = JSON.parse(
        run(work, "tar", ["-xOf", filename, "package/package.json"]),
      );
      assert.equal(packed.name, name(key));
      assert.deepEqual(
        packed.dependencies ?? {},
        key === "app-types"
          ? {}
          : {
              "vfirebase-app-types": require(
                path.join(pkg("app-types"), "package.json"),
              ).version,
            },
      );
      dependencies[name(key)] = "file:../" + filename;
    }
    for (const manager of ["npm", "bun"]) {
      const dir = path.join(work, manager);
      fs.mkdirSync(dir);
      fs.writeFileSync(
        path.join(dir, "package.json"),
        JSON.stringify({
          name: "consumer",
          private: true,
          dependencies,
          ...(manager === "bun" ? { overrides: dependencies } : {}),
        }),
      );
      const flags = ["--offline", "--ignore-scripts"];
      run(dir, manager, ["install", ...flags]);
      fs.rmSync(path.join(dir, "node_modules"), {
        recursive: true,
        force: true,
      });
      run(dir, manager, [
        ...(manager === "npm" ? ["ci"] : ["install", "--frozen-lockfile"]),
        ...flags,
      ]);
      verify(
        dir,
        id,
        false,
        manager + " packed / TypeScript " + compiler().version,
      );
      if (selected.length > 1) require("./sdk-types.cjs")(dir, selected);
    }
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}
if (require.main === module) check(process.argv[2]);
module.exports = { pkg, control, inputs };
