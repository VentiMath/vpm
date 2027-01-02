"use strict";

const path = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");

module.exports = function installed(dir, manager, run, installOnly) {
  const modules = path.join(dir, "node_modules");
  const entry = (name, file = "index.mjs") => path.join(modules, name, file);
  assert.ok(!fs.existsSync(entry("@firebase/app", "package.json")));
  const probe = path.join(dir, "registry.mjs");
  fs.writeFileSync(probe, `
    import {createRequire} from "node:module";
    import assert from "node:assert/strict";
    import {getApp, initializeApp, deleteApp} from "vfirebase-app";
    const common = createRequire(import.meta.url)("vfirebase-app");
    const config = {projectId: "demo-registry", appId: "1:1:web:trial"};
    const app = initializeApp(config);
    assert.equal(common.getApp(),app);
    assert.equal(common.initializeApp({...config}),app);
    assert.equal(getApp(),app);
    await deleteApp(app);
    assert.equal(common.getApps().length,0);
  `);
  for (const runtime of ["node", "bun"]) {
    run(runtime, [probe], dir);
    if (!installOnly) {
      run(runtime, [require.resolve("./app.cjs")], dir, {
        VCLIENT_ENTRY: entry("vfirebase-app", "index.cjs"),
      });
    }
  }
  if (!installOnly) {
    process.stdout.write(run("node", [require.resolve("./auth-chrome.cjs")], dir, {
      VAPP_BROWSER: entry("vfirebase-app"),
      VAUTH_BROWSER: entry("vfirebase-auth"),
      VAUTH_CALLBACK: entry("vfirebase-auth", "callback.cjs"),
      VSTORAGE_BROWSER: entry("vfirebase-storage"),
    }));
  }
  console.log(manager, "installed Firebase web registry passed");
};
