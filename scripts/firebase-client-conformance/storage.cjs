"use strict";
const assert = require("node:assert/strict");
require("./current/node_modules/fake-indexeddb/auto");
const api = require(
  process.env.VCLIENT_ENTRY || "../../packages/vfirebase-app",
);
async function read(id, name) {
  const app = api.initializeApp({ appId: id }, name);
  const heartbeat = api._getProvider(app, "heartbeat").getImmediate();
  await heartbeat.triggerHeartbeat();
  const result = await heartbeat.getHeartbeatsHeader();
  await api.deleteApp(app);
  return result;
}
(async () => {
  const first = await read("demo", "a");
  assert.ok(first.length > 0 && first.length <= 1024);
  assert.equal(
    await read("demo", "a"),
    "",
    "must deduplicate across app recreation",
  );
  assert.ok(await read("demo", "b"), "named apps keep independent records");
  assert.ok(
    await read("demo2", "a"),
    "project changes must not reuse the same record",
  );
  console.log(
    "One daily heartbeat across recreation, with isolated names and app IDs.",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
