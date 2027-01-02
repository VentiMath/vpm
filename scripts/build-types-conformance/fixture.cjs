"use strict";
const { compiler, root } = require("../platform-types.cjs");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");

function run(command, args, cwd) {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: "pipe",
      maxBuffer: 12 * 1024 * 1024,
    });
  } catch (error) {
    throw Error(
      command +
        " failed\n" +
        String(error.stdout).slice(0, 12000) +
        "\n" +
        String(error.stderr).slice(0, 800),
    );
  }
}
function fixture(pkg, action) {
  const mail = pkg === "vmailparser-types" || pkg === "vsmtp-server-types";
  const controlDir = mail
    ? path.join(__dirname, "mail")
    : pkg === "vbun-types"
      ? path.join(__dirname, "bun")
      : __dirname;
  const modules = path.join(controlDir, "node_modules");
  const base = path.join(root, "packages", pkg);
  const { upstream } = require(path.join(base, "PROVENANCE.json"));
  const reference = path.join(modules, upstream.name);
  const meta = require(path.join(reference, "package.json"));
  assert.equal(meta.version, upstream.version);
  const tsc = compiler();
  const tmp = fs.mkdtempSync(
    path.join(fs.realpathSync(os.tmpdir()), "vpm-declarations-"),
  );
  const workload = fs.readFileSync(
    path.join(base, "test", "consumer.mts"),
    "utf8",
  );
  const extraConsumer =
    pkg === "vbun-types"
      ? fs.readFileSync(path.join(base, "test/process.test.mts"), "utf8")
      : "";
  const ambient = mail || pkg === "vbun-types" || pkg === "vthree-types";
  function prepare(id, dir, extra = false, repeat = 1) {
    const cwd = path.join(tmp, id),
      file = path.resolve(
        dir,
        pkg === "vthree-types" && dir === reference
          ? meta.exports["."].import.replace(/\.js$/, ".d.ts")
          : pkg === "vbun-types" &&
              dir === reference &&
              Number(tsc.version.split(".")[1]) >= 1
            ? "ts7.1/index.d.ts"
            : require(path.join(dir, "package.json")).types,
      );
    fs.mkdirSync(cwd);
    const local = path.join(cwd, "node_modules");
    if ((mail || pkg === "vthree-types") && dir !== reference) {
      // Keep runtime resolution while excluding the automatic @types fallback.
      fs.mkdirSync(path.join(local, "@types"), { recursive: true });
      for (const dep of mail ? ["@types/node"] : ["three", "@types/node"])
        fs.symlinkSync(
          path.join(modules, dep),
          path.join(local, dep),
          "junction",
        );
    } else fs.symlinkSync(modules, local, "junction");
    // Three uses a triple-slash type reference. The temporary type root
    // intentionally has the name it requests even for a packed VPM install.
    let typeRoots;
    if (pkg === "vwebxr-types") {
      const root = path.join(cwd, "ambient");
      fs.mkdirSync(root);
      fs.symlinkSync(dir, path.join(root, "webxr"), "junction");
      typeRoots = [root, path.join(modules, "@types")];
    }
    const files = [];
    if (ambient && !extra && (pkg === "vbun-types" || dir !== reference))
      files.push(file);
    for (let i = 0; i < repeat; i++) {
      const name = "consumer-" + i + ".mts";
      fs.writeFileSync(path.join(cwd, name), workload);
      files.push(name);
      if (extraConsumer) {
        const child = "process-" + i + ".mts";
        fs.writeFileSync(path.join(cwd, child), extraConsumer);
        files.push(child);
      }
    }
    const paths = { [upstream.name]: [file] };
    // A consumer imports the bare module, not its registry @types name.
    if (mail && dir === reference) paths[upstream.name.slice(7)] = [file];
    if (pkg === "vestree-types") paths.estree = [file];
    if (pkg === "vcsstype") {
      // Resolve the same UI declarations in both comparisons. Their peer
      // queries must see the same React and CSS types as the fixture.
      paths.react = [path.join(modules, "@types/react/index.d.ts")];
      for (const name of [
        "vmui-system",
        "vmui-styled-engine",
        "vmui-private-theming",
        "vemotion-serialize",
        "vemotion-utils",
        "vemotion-sheet",
        "vemotion-cache",
        "vemotion-react",
        "vemotion-styled",
      ]) {
        paths[name] = [
          path.join(
            root,
            "packages",
            name,
            name.startsWith("vmui-") ? "index.d.mts" : "index.d.ts",
          ),
        ];
      }
    }
    if (extra) {
      // Exercise the archive's own name through package exports as well.
      const probe = path.join(path.dirname(path.dirname(dir)), id + ".mts");
      fs.writeFileSync(
        probe,
        ambient
          ? '/// <reference types="' + pkg + '" />\n'
          : 'import type * as Public from "' + pkg + '"\n',
      );
      files.push(probe);
      const check = path.join(base, "test", "trees.cjs");
      if (fs.existsSync(check)) {
        files.push("trees.mts");
        fs.writeFileSync(path.join(cwd, "trees.mts"), require(check)(require));
      }
    }
    return function compile(mode = "Bundler", skip = false) {
      const options = {
        compilerOptions: {
          noEmit: true,
          strict: true,
          skipLibCheck: skip,
          target: "ESNext",
          module: mode === "Bundler" ? "ESNext" : "NodeNext",
          moduleResolution: mode,
          types: ["node"],
          typeRoots,
          paths,
        },
        files,
      };
      fs.writeFileSync(
        path.join(cwd, "tsconfig.json"),
        JSON.stringify(options),
      );
      const before = performance.now();
      const out = run(
        process.execPath,
        [
          tsc.path,
          "-p",
          "tsconfig.json",
          "--listFiles",
          "--extendedDiagnostics",
          "--pretty",
          "false",
        ],
        cwd,
      );
      const wall = performance.now() - before;
      const listed = out.replaceAll("\\", "/").split(/\r?\n/);
      assert(
        listed.includes(file.replaceAll("\\", "/")) ||
          (typeRoots &&
            listed.includes(
              path
                .join(typeRoots[0], "webxr", "index.d.ts")
                .replaceAll("\\", "/"),
            )),
        file + " was not loaded",
      );
      const unwanted = listed.filter(
        (line) =>
          dir !== reference &&
          line.includes("/node_modules/" + upstream.name + "/"),
      );
      assert.deepEqual(unwanted, [], "a second copy resolved");
      if (mail && dir !== reference) {
        assert(!listed.some(file => /\/@types\/(mailparser|smtp-server|nodemailer)\//.test(file)));
      }
      function metric(name) {
        const s = listed.find((l) => l.startsWith(name + ":"));
        const value = parseFloat(s?.slice(name.length + 1));
        assert(Number.isFinite(value), name);
        return value;
      }
      return {
        wallMs: +wall.toFixed(2),
        memoryK: metric("Memory used"),
        files: metric("Files"),
        checkMs: Math.round(metric("Check time") * 1000),
        instantiations: metric("Instantiations"),
      };
    };
  }
  try {
    return action({
      tmp,
      base,
      reference,
      meta,
      upstream,
      controlDir,
      tsc,
      prepare,
      workload: workload + extraConsumer,
      note: extraConsumer
        ? "Each copy also checks [piped child processes, delays and collection](../test/process.test.mts)."
        : undefined,
    });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
module.exports = { fixture, run };
