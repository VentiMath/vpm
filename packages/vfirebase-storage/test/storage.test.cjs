"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const api = require(process.env.VCLIENT_ENTRY || "../index.cjs");
const apps = require("../../vfirebase-app");
const {
  listen,
} = require("../../../scripts/firebase-client-conformance/upload-server.cjs");
const bucket = "demo-local.appspot.com",
  unit = 262144;
let count = 0;
function provider(app, name, getToken) {
  app.container.addComponent({
    name,
    type: "PRIVATE",
    instantiationMode: "LAZY",
    multipleInstances: false,
    instanceFactory: () => ({ getToken }),
  });
}
async function scene(fn) {
  const host = await listen(),
    app = apps.initializeApp(
      { appId: "app-1", storageBucket: bucket },
      "client" + ++count,
    );
  const storage = api.getStorage(app);
  api.connectStorageEmulator(storage, "127.0.0.1", host.port);
  const target = api.ref(storage, "trip-uploads/test/pass.jpg");
  const upload = (data, meta) => api.uploadBytesResumable(target, data, meta);
  try {
    await fn({ app, storage, host, target, upload });
  } finally {
    host.close();
    if (!app.isDeleted) await apps.deleteApp(app);
  }
}
const problem = (code) => (e) =>
  e instanceof api.StorageError && e.code === "storage/" + code;
test("service identity, nested paths, URL forms and invalid inputs", () =>
  scene(({ app, storage, target, upload }) => {
    assert.equal(api.getStorage(app), storage);
    const alt = api.getStorage(app, "gs://demo-2.appspot.com");
    assert.equal(alt, api.getStorage(app, "gs://demo-2.appspot.com"));
    assert.notEqual(alt, storage);
    assert.equal(api.ref(alt).bucket, "demo-2.appspot.com");
    assert.equal(target.root.parent, null);
    assert.equal(
      api.ref(
        storage,
        "https://firebasestorage.googleapis.com/v0/b/demo.local/o/a%2Fb?alt=media",
      ).fullPath,
      "a/b",
    );
    assert.throws(
      () => api.ref(target, "gs://x/y"),
      problem("invalid-argument"),
    );
    assert.throws(
      () => api.getStorage(app, "gs://bucket/path"),
      problem("invalid-url"),
    );
    assert.throws(
      () => api.uploadBytesResumable(target.root, new Uint8Array(0)),
      problem("invalid-root-operation"),
    );
    assert.throws(() => upload("invalid"), problem("invalid-argument"));
    assert.throws(
      () => upload(new Uint8Array(), { contentType: "image/png\r\nbad" }),
      problem("invalid-argument"),
    );
  }));
test("sliced bytes and metadata are frozen for transport, no extra data", () =>
  scene(async ({ upload, host }) => {
    const bytes = new Uint8Array([9, 1, 2, 3, 8]),
      meta = { customMetadata: { source: "one" }, contentType: "image/jpeg" };
    const task = upload(bytes.subarray(1, 4), meta);
    bytes.fill(7);
    meta.customMetadata.source = "two";
    const done = await task;
    assert.equal(done.metadata.customMetadata.source, "one");
    assert.deepEqual([...host.files[0].body], [1, 2, 3]);
    assert.equal(done.state, "success");
    assert.equal(task.cancel(), false);
    let count = 0;
    task.on("state_changed")({
      complete() {
        count++;
      },
    });
    await Promise.resolve();
    assert.equal(count, 1);
  }));
test("refreshes real provider slots for each request and retains the app identity", () =>
  scene(async ({ app, host, upload }) => {
    let request = 0;
    provider(app, "auth-internal", async () => ({
      accessToken: "fixture" + ++request,
    }));
    provider(app, "app-check-internal", async () => ({ token: "demo" }));
    await upload(new ArrayBuffer(unit + 1));
    assert.deepEqual(
      host.requests.map((r) => r.headers.authorization),
      ["Firebase fixture1", "Firebase fixture2", "Firebase fixture3"],
    );
    for (const { headers } of host.requests) {
      assert.equal(headers["x-firebase-appcheck"], "demo");
      assert.equal(headers["x-firebase-gmpid"], "app-1");
    }
  }));
test("reconciles a lost second chunk acknowledgement without duplicating bytes", () =>
  scene(async ({ host, upload }) => {
    host.dropAt = unit * 3;
    const bytes = Buffer.alloc(unit * 4, 12);
    await upload(bytes);
    assert.ok(host.files[0].body.equals(bytes));
    assert.deepEqual(
      host.requests.map((r) => r.command),
      ["start", "upload", "upload", "query", "upload, finalize"],
    );
  }));
test("rejects unoffered offsets and exhausted retries", () =>
  scene(async ({ host, storage, upload }) => {
    host.dropAt = unit;
    host.reported = unit + 1;
    await assert.rejects(upload(Buffer.alloc(unit * 2)), problem("unknown"));
    storage.maxUploadRetryTime = 0;
    host.status = 503;
    await assert.rejects(
      upload(Buffer.alloc(2)),
      problem("retry-limit-exceeded"),
    );
  }));
test("pause, resume, unsubscribe and observe completion", () =>
  scene(async ({ upload, host }) => {
    const task = upload(Buffer.alloc(2 * unit, 7));
    let paused = false,
      complete = 0,
      stale = 0;
    const off = task.on("state_changed", () => stale++);
    off();
    task.on(
      "state_changed",
      (snap) => {
        if (!paused && snap.bytesTransferred === unit) {
          paused = task.pause();
          assert.equal(task.snapshot.state, "paused");
          assert.equal(task.resume(), true);
        }
      },
      null,
      () => complete++,
    );
    await task;
    await Promise.resolve();
    assert.equal(complete, 1);
    assert.equal(stale, 0);
    assert.ok(paused);
    assert.equal(host.files.length, 1);
    assert.ok(host.requests.some((r) => r.command === "query"));
  }));
test("cancel while awaiting Auth and delete while paused do not put bytes on the wire", () =>
  scene(async ({ upload, app, host }) => {
    let release;
    provider(
      app,
      "auth-internal",
      () =>
        new Promise((r) => {
          release = r;
        }),
    );
    const task = upload(new ArrayBuffer(3));
    assert.equal(task.cancel(), true);
    assert.equal(task.resume(), false);
    release(null);
    await assert.rejects(task, problem("canceled"));
    const t = upload(new ArrayBuffer(1));
    t.pause();
    await apps.deleteApp(app);
    await assert.rejects(t, problem("app-deleted"));
    assert.throws(() => upload(new ArrayBuffer(1)), problem("app-deleted"));
    assert.equal(host.requests.length, 0);
  }));
test("never follow foreign session URLs or redirects", () =>
  scene(async ({ host, upload }) => {
    const other = await listen();
    try {
      host.nextURL = other.origin + "/foreign";
      await assert.rejects(upload(Buffer.alloc(unit + 1)), problem("unknown"));
      host.handle = (_, res) => {
        res.writeHead(307, { Location: other.origin + "/foreign" });
        res.end();
        return true;
      };
      await assert.rejects(upload(Buffer.alloc(2)), problem("unknown"));
      assert.equal(other.requests.length, 0);
    } finally {
      other.close();
    }
  }));
test("success must identify the same bucket, object and byte length", () =>
  scene(async ({ host, upload }) => {
    for (const override of [
      { size: "3" },
      { bucket: "another" },
      { name: "truncated" },
    ]) {
      host.override = override;
      await assert.rejects(upload(Buffer.alloc(2)), problem("unknown"));
    }
  }));
test("a stalled response respects the retry limit", () =>
  scene(async ({ storage, host, upload }) => {
    storage.maxUploadRetryTime = 0;
    host.handle = () => true;
    await assert.rejects(
      upload(new Uint8Array([1])),
      problem("retry-limit-exceeded"),
    );
  }));
