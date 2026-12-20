"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  { createHash } = require("node:crypto");
const u = require(process.env.VCLIENT_ENTRY || "../index.cjs");
const tick = () => new Promise((r) => setTimeout(r, 0));
test("late completion and failure are asynchronous, replayed once and cancellable", async () => {
  for (const end of ["error", "complete"]) {
    const failure = Error("expected"),
      events = [];
    const listen = u.createSubscribe((s) => {
      s.next(1);
      s[end](failure);
      s.next(2);
      s.complete();
    });
    const observer = {
      next: (x) => events.push(x),
      error: (e) => events.push(e),
      complete: () => events.push("end"),
    };
    listen(observer);
    await tick();
    const result = end === "error" ? failure : "end";
    assert.deepEqual(events, [1, result]);
    listen(observer)();
    listen(observer);
    assert.deepEqual(events, [1, result]);
    await tick();
    assert.deepEqual(events, [1, result, result]);
  }
});
test("unsubscribe drops queued work, holder is released once per empty transition", async () => {
  let observer,
    empty = 0;
  const subscribe = u.createSubscribe(
    (o) => {
      observer = o;
    },
    () => empty++,
  );
  const calls = [];
  const off = subscribe((v) => calls.push(v));
  await tick();
  observer.next(1);
  off();
  off();
  const leave = subscribe((v) => calls.push(v));
  observer.next(2);
  await tick();
  leave();
  assert.deepEqual(calls, [2]);
  assert.equal(empty, 2);
});
test("callback arity, deferred rejection and timeout", async () => {
  const a = new u.Deferred(),
    b = new u.Deferred(),
    fail = Error("fail");
  let n;
  a.wrapCallback(function (one) {
    n = arguments.length;
  })(null, 5);
  assert.equal(await a.promise, 5);
  assert.equal(n, 1);
  b.wrapCallback()(fail);
  await assert.rejects(b.promise, fail);
  assert.equal(await u.promiseWithTimeout(Promise.resolve(2), 50), 2);
  assert.equal(
    await u.promiseWithTimeout(new Promise(() => {}), 2).catch((x) => x),
    "timeout!",
  );
});
test("copy and query operations handle own properties, nested dates and reserved keys", () => {
  const src = JSON.parse(
    '{"constructor":{"key":1},"__proto__":{"mark":true},"a":[{"x":2}]}',
  );
  src.when = new Date(1);
  const dest = u.deepExtend({ other: 3 }, src);
  assert.equal(Object.prototype.mark, undefined);
  assert.equal(Object.key, undefined);
  assert.notEqual(dest.a[0], src.a[0]);
  assert.notEqual(dest.when, src.when);
  assert.equal(dest.other, 3);
  assert.equal(u.deepEqual(new Date(1), new Date(2)), false);
  assert.equal(u.deepEqual([], {}), false);
  assert.equal(u.deepEqual({ a: undefined }, { b: undefined }), false);
  assert.equal(u.safeGet({}, "constructor"), undefined);
  const obj = u.querystringDecode("?__proto__=ok&part=a=b&flag");
  assert.equal(obj.__proto__, "ok");
  assert.equal(obj.part, "a=b");
  assert.equal(obj.flag, "");
  assert.equal(u.extractQuerystring("/path"), "");
  assert.equal(u.extractQuerystring("?k=v#f"), "?k=v");
});
test("byte encoding round trips Unicode, rejects invalid input and bounds work per chunk", () => {
  for (const text of ["", "一❤️😀", "a".repeat(120000), "\ufeff", "\0"]) {
    const bytes = Buffer.from(text);
    assert.equal(u.stringLength(text), bytes.length);
    assert.equal(
      u.base64urlEncodeWithoutPadding(text),
      bytes.toString("base64url"),
    );
    assert.equal(u.base64Decode(u.base64Encode(text)), text);
  }
  for (const s of ["X", "bad!", "?", "a===", "=a"]) {
    assert.throws(
      () => u.base64.decodeStringToByteArray(s, true),
      u.DecodeBase64StringError,
    );
    assert.equal(u.base64Decode(s), null);
  }
});
test("streaming Realtime Database checksums match platform hashes across block boundaries", async () => {
  const sum = new u.Sha1();
  for (const size of [0, 1, 55, 56, 57, 63, 64, 65, 128, 129, 513, 16384]) {
    const bytes = Buffer.alloc(size);
    for (let i = 0; i < size; i++) bytes[i] = 31 * i;
    sum.reset();
    for (let i = 0; i < size; i += 7) sum.update(bytes.subarray(i, i + 7));
    assert.deepEqual(sum.digest(), [
      ...createHash("sha1").update(bytes).digest(),
    ]);
  }
  sum.reset();
  sum.update("abcde", 3);
  assert.deepEqual(sum.digest(), [
    ...createHash("sha1").update("abc").digest(),
  ]);
  assert.equal(
    await u.generateSHA256Hash("猫"),
    createHash("sha256").update("猫").digest("hex"),
  );
});
test("configuration is read at call time and validates ports", () => {
  const previous = globalThis.__FIREBASE_DEFAULTS__;
  try {
    const emulatorHosts = {
      auth: "localhost:9099",
      db: "127.0.0.1:9000",
      store: "[::1]:8080",
    };
    globalThis.__FIREBASE_DEFAULTS__ = {
      emulatorHosts,
      config: { projectId: "demo" },
      _authIdTokenMaxAge: 2,
    };
    assert.equal(u.getExperimentalSetting("authIdTokenMaxAge"), 2);
    assert.deepEqual(u.getDefaultAppConfig(), { projectId: "demo" });
    assert.deepEqual(u.getDefaultEmulatorHostnameAndPort("auth"), [
      "localhost",
      9099,
    ]);
    assert.deepEqual(u.getDefaultEmulatorHostnameAndPort("store"), [
      "::1",
      8080,
    ]);
    assert.deepEqual(u.getDefaultEmulatorHostnameAndPort("db"), [
      "127.0.0.1",
      9000,
    ]);
    for (const port of ["12x", "0", "65536", "NaN", "1.1"]) {
      emulatorHosts.db = "localhost:" + port;
      assert.throws(() => u.getDefaultEmulatorHostnameAndPort("db"));
    }
  } finally {
    if (previous === undefined) delete globalThis.__FIREBASE_DEFAULTS__;
    else globalThis.__FIREBASE_DEFAULTS__ = previous;
  }
});
test("emulator metadata and error data retain their original values", () => {
  const tok = u.createMockUserToken(
    { user_id: "demo", iat: 100, d: { role: "fixture" } },
    "demo-local",
  );
  assert.equal(u.issuedAtTime(tok), 100);
  assert.deepEqual(u.decode(tok).data, { role: "fixture" });
  assert.equal(u.isValidTimestamp(tok), false);
  assert.equal(u.isValidFormat("invalid"), false);
  const data = { msg: 0 };
  const err = new u.ErrorFactory("svc", "Demo", {
    bad: "{$msg} {$absent}",
  }).create("bad", data);
  assert.equal(err.message, "Demo: 0 <absent?> (svc/bad).");
  assert.equal(err.customData, data);
  assert.ok(err instanceof u.FirebaseError);
});
