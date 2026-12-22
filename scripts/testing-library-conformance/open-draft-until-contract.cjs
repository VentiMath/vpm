"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("@open-draft/until"),
  v = require(directory("vopen-draft-until"));
async function main() {
  for (const value of [
    undefined,
    null,
    0,
    1,
    false,
    "",
    "ok",
    { response: 201 },
    new Error("worker"),
  ]) {
    for (const f of [
      () => Promise.resolve(value),
      () => Promise.reject(value),
      () => {
        throw value;
      },
    ])
      a.deepEqual(await v.until(f), await ref.until(f));
  }
  for (const api of [v, ref]) {
    let done;
    const pending = new Promise((resolve) => (done = resolve));
    const order = [];
    const wait = api
      .until(() => pending)
      .then((r) => {
        a.equal(r.data.status, 200);
        order.push("request");
      });
    order.push("registered");
    done({ status: 200 });
    await wait;
    a.deepEqual(order, ["registered", "request"]);
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
