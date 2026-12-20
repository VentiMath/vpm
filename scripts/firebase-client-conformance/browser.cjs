"use strict";
const path = require("node:path"),
  assert = require("node:assert/strict");
const aliases = process.argv[2]
  ? JSON.parse(process.argv[2])
  : Object.fromEntries(
      ["util", "logger"].map((name) => [
        name,
        path.resolve(
          __dirname,
          "../../packages/vfirebase-" + name + "/index.mjs",
        ),
      ]),
    );
require("./scene.cjs")(path.join(__dirname, "build.mjs"), (run) => {
  const control = run("control", "{}");
  assert.deepEqual(control, {
    app: "check",
    names: ["check", "[DEFAULT]"],
    reused: true,
    endpoints: [9099, "localhost:8080"],
    stable: true,
    serverTime: "function",
    google: "google.com",
    events: ["warn"],
    sameAuth: true,
    sameStore: true,
    sameWrapper: false,
    signedOut: true,
    doc: "pages/demo",
    database: "demo",
    storage: "notes/demo.txt",
    binary: "AP8B",
  });
  assert.deepEqual(run("vpm", JSON.stringify(aliases)), control);
  console.log(
    "Chrome: Firebase compat, Auth, Firestore, Realtime Database and Storage match with " +
      Object.keys(aliases).join(", "),
  );
});
