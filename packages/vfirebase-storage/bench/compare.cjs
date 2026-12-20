"use strict";
const path = require("node:path"),
  assert = require("node:assert/strict");
require("../../../scripts/check-bun.cjs");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/firebase-client-conformance",
  control = fixture + "/current/node_modules/@firebase/storage";
const {
  listen,
} = require("../../../scripts/firebase-client-conformance/upload-server.cjs");
const load = require("node:module").createRequire(
  path.resolve(root, fixture, "current/package.json"),
);
const clients = [];
const object = "trip-uploads/demo/f7f71c30-ee19-41ab-a072-fad50ff02c5c.png";
function bind(file) {
  const sdk = require(file),
    app = load("@firebase/app").initializeApp(
      { appId: "1:1:web:test", storageBucket: "demo-local.appspot.com" },
      "bench" + clients.length,
    );
  const service = sdk.getStorage(app);
  clients.push({ app });
  return { sdk, app, service };
}
function upload(size) {
  return {
    name: `upload ${size / 1024} KiB over loopback`,
    async: true,
    async make(file) {
      const { sdk, service } = bind(file);
      const host = await listen();
      clients.at(-1).host = host;
      sdk.connectStorageEmulator(service, "127.0.0.1", host.port, {
        mockUserToken: "fixture",
      });
      const data = new File([Buffer.alloc(size, 7)], "pass.png", {
        type: "image/png",
      });
      return async () => {
        host.requests.length = 0;
        host.files.length = 0;
        host.sessions.clear();
        const snap = await sdk.uploadBytesResumable(
          sdk.ref(service, object),
          data,
          { contentType: data.type },
        );
        return snap.metadata.size;
      };
    },
    validate: (actual) => {
      assert.equal(actual, size);
      assert.ok(
        clients.at(-1).host.files[0].body.equals(Buffer.alloc(size, 7)),
      );
    },
  };
}
const cases = [
  {
    name: "service lookup on the active client",
    make(file) {
      const { sdk, app, service } = bind(file);
      return () => sdk.getStorage(app) === service;
    },
    validate: assert.ok,
  },
  {
    name: "boarding pass reference",
    make(file) {
      const { sdk, service } = bind(file);
      return () => sdk.ref(service, object).fullPath;
    },
    validate: (value) => assert.equal(value, object),
  },
  upload(64 * 1024),
  upload(1024 * 1024),
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    cases,
    upstream: require.resolve(path.resolve(root, control)),
    vpm: path.join(root, "index.cjs"),
    files: [
      "index.cjs",
      "index.mjs",
      "upload.cjs",
      "PROVENANCE.json",
      "package.json",
      "bench/compare.cjs",
      "../../scripts/check-bun.cjs",
      control,
      fixture + "/current/node_modules/@firebase/app",
      fixture + "/current/package-lock.json",
      fixture + "/upload-server.cjs",
    ],
    async cleanup() {
      for (const { host, app } of clients) {
        host?.close();
        await load("@firebase/app").deleteApp(app);
      }
    },
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
