"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path"),
  { createRequire } = require("node:module");
const { listen } = require("./upload-server.cjs");
const candidate = require(
  process.env.VCLIENT_ENTRY || "../../packages/vfirebase-storage",
);
const bucket = "demo-local.appspot.com";
async function exercise(apps, api) {
  const host = await listen(),
    app = apps.initializeApp({ storageBucket: bucket, appId: "1:1:web:test" });
  const s = api.getStorage(app);
  try {
    assert.equal(s, api.getStorage(app));
    assert.equal(s.app, app);
    api.connectStorageEmulator(s, "127.0.0.1", host.port, {
      mockUserToken: "test-token",
    });
    const ref = api.ref(s, "//trip-uploads//demo///");
    const target = api.ref(ref, "/a + #1-é.png");
    const rows = [
      ref.fullPath,
      ref.name,
      target.toString(),
      target.parent.fullPath,
      target.root.fullPath,
      api.ref(s, "gs://another.bucket/path").bucket,
    ];
    for (const size of [0, 1024, 262144, 262145, 1100000, 5242879]) {
      const data = Uint8Array.from({ length: 257 }, (_, i) => i);
      const bytes = Buffer.alloc(size);
      bytes.fill(data);
      const file = new File([bytes], "fixture.png", { type: "image/png" });
      const start = host.requests.length;
      const task = api.uploadBytesResumable(target, file, {
        contentType: file.type,
      });
      const events = [];
      const done = new Promise((resolve, reject) =>
        task.on(
          "state_changed",
          (x) => events.push(x.bytesTransferred),
          reject,
          resolve,
        ),
      );
      const snap = await task;
      await done;
      assert.equal(snap.ref, target);
      assert.equal(snap.task, task);
      assert.equal(events.at(-1), size);
      const received = host.files.at(-1);
      assert.ok(received.body.equals(bytes), "byte mismatch");
      assert.equal(received.name, target.fullPath);
      const requests = host.requests.slice(start);
      for (const r of requests)
        assert.equal(r.headers.authorization, "Firebase test-token");
      rows.push([
        snap.state,
        snap.bytesTransferred,
        snap.totalBytes,
        snap.metadata.size,
        snap.metadata.name,
        snap.metadata.fullPath,
        snap.metadata.contentType,
        requests.map((r) => [
          r.protocol,
          r.command,
          r.headers["x-goog-upload-offset"],
          r.command === "start" ? null : r.command ? r.bytes : null,
        ]),
      ]);
    }
    for (const code of [401, 403]) {
      host.status = code;
      const error = await api
        .uploadBytesResumable(target, new Uint8Array(2))
        .catch((e) => e.code);
      rows.push(error);
      assert.equal(typeof error, "string");
    }
    return rows;
  } finally {
    host.close();
    await apps.deleteApp(app);
  }
}
(async () => {
  for (const folder of [".", "current"]) {
    const load = createRequire(path.resolve(__dirname, folder, "package.json"));
    const apps = load("@firebase/app");
    const expected = await exercise(apps, load("@firebase/storage"));
    assert.deepEqual(await exercise(apps, candidate), expected);
    console.log(
      folder,
      "storage control matched across six sizes, two rejections and reference lookup",
    );
  }
  await exercise(require("../../packages/vfirebase-app"), candidate);
  console.log("VPM App and Storage passed together");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
