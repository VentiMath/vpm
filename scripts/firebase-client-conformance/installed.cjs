"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { root, compile, clean } = require("../platform-types.cjs");
module.exports = function installed(
  dir,
  manager,
  run,
  name = "vfirebase-storage",
) {
  assert.ok(["vfirebase-auth", "vfirebase-storage"].includes(name));
  const auth = name === "vfirebase-auth";
  const folder = path.join(dir, "node_modules", name);
  const source = path.join(root, "packages", name, "test");
  const entry = path.join(folder, "index.cjs");
  const env = auth
    ? { VAUTH_ENTRY: entry, VAUTH_CALLBACK: path.join(folder, "callback.cjs") }
    : { VCLIENT_ENTRY: entry };
  const probe = path.join(dir, "probe.mjs");
  const imports = auth
    ? {
        [name]: [
          "initializeAuth",
          "signInWithCredential",
          "linkWithCredential",
          "signInWithPopup",
          "linkWithPopup",
        ],
        [name + "/browser"]: ["renderGoogleButton", "prepareAppleSignIn"],
        [name + "/callback"]: ["handleAuthCallback"],
      }
    : {
        [name]: [
          "getStorage",
          "ref",
          "uploadBytesResumable",
          "connectStorageEmulator",
          "StorageError",
        ],
      };
  fs.writeFileSync(
    probe,
    `import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
for (const [specifier,keys] of Object.entries(${JSON.stringify(imports)})){
 const api=await import(specifier), cjs=require(specifier);
 for(const key of keys) if(typeof api[key]!=="function") throw Error("missing "+specifier+"/"+key);
 for(const key of Object.keys(cjs)) if(api[key]!==cjs[key])throw Error('split export '+specifier+'/'+key);
}`,
  );
  for (const runtime of ["node", "bun"]) {
    run(runtime, [probe], dir);
    run(
      runtime,
      [path.join(__dirname, auth ? "auth.cjs" : "upload.cjs")],
      dir,
      env,
    );
    run(
      runtime,
      [
        runtime === "node" ? "--test" : "test",
        path.join(source, auth ? "auth.test.cjs" : "storage.test.cjs"),
      ],
      dir,
      env,
    );
  }
  const fixture = fs.readFileSync(path.join(source, "types.ts"), "utf8");
  const domConsumer = auth
    ? `
    const container=document.createElement("div");
    const stop=renderGoogleButton(auth,container,{
      clientId:"test", onSuccess(result){void result.user.uid;},onError(error){void error;}
    });
    stop();
  `
    : `
    declare const file:File;
    const receipt = await uploadBytesResumable(object, file, {contentType:file.type});
    const path:string=receipt.ref.fullPath;
  `;
  for (const [mode, ext] of [
    ["NodeNext", "cts"],
    ["NodeNext", "mts"],
    ["Bundler", "ts"],
  ]) {
    const file = path.join(dir, "consumer." + ext);
    fs.writeFileSync(file, fixture + (ext === "ts" ? domConsumer : ""));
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
  const browser = path.join(folder, "index.mjs");
  process.stdout.write(
    manager +
      " " +
      run(
        "node",
        [path.join(__dirname, auth ? "auth-chrome.cjs" : "upload-chrome.cjs")],
        dir,
        auth ? { ...env, VAUTH_BROWSER: browser } : { VCLIENT_ENTRY: browser },
      ),
  );
};
