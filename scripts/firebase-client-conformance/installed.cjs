"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { root, compile, clean } = require("../platform-types.cjs");
module.exports = function installed(dir, manager, run) {
  const folder = path.join(dir, "node_modules/vfirebase-storage");
  const source = path.join(root, "packages/vfirebase-storage/test");
  const env = { VCLIENT_ENTRY: path.join(folder, "index.cjs") };
  const probe = path.join(dir, "probe.mjs");
  fs.writeFileSync(
    probe,
    `import * as api from 'vfirebase-storage';
import {createRequire} from 'node:module';
const cjs=createRequire(import.meta.url)('vfirebase-storage');
for (const name of ['getStorage','ref','uploadBytesResumable','connectStorageEmulator','StorageError']){
 if(typeof api[name]!=='function'||api[name]!==cjs[name])throw Error('split export '+name);
}`,
  );
  for (const runtime of ["node", "bun"]) {
    run(runtime, [probe], dir);
    run(runtime, [path.join(__dirname, "upload.cjs")], dir, env);
    run(
      runtime,
      [
        runtime === "node" ? "--test" : "test",
        path.join(source, "storage.test.cjs"),
      ],
      dir,
      env,
    );
  }
  const fixture = fs.readFileSync(path.join(source, "types.ts"), "utf8");
  for (const [mode, ext] of [
    ["NodeNext", "cts"],
    ["NodeNext", "mts"],
    ["Bundler", "ts"],
  ]) {
    const file = path.join(dir, "consumer." + ext);
    fs.writeFileSync(
      file,
      fixture +
        (ext === "ts"
          ? `
    declare const file:File;
    const receipt = await uploadBytesResumable(object, file, {contentType:file.type});
    const path:string=receipt.ref.fullPath;
  `
          : ""),
    );
    const result = compile({
      compilerOptions: {
        module: mode === "Bundler" ? "ESNext" : "NodeNext",
        moduleResolution: mode,
        target: "ESNext",
        strict: true,
        types: [],
        lib: ext === "ts" ? ["ESNext", "DOM"] : ["ESNext"],
        noEmit: true,
        skipLibCheck: false,
      },
      files: [file],
    });
    clean(result);
    const resolved = path.join(
      folder,
      ext === "cts" ? "index.d.cts" : "index.d.mts",
    );
    assert.ok(
      result.files.includes(resolved),
      "Expected installed declaration " + resolved,
    );
  }
  process.stdout.write(
    manager +
      " " +
      run("node", [path.join(__dirname, "upload-chrome.cjs")], dir, {
        VCLIENT_ENTRY: path.join(folder, "index.mjs"),
      }),
  );
};
