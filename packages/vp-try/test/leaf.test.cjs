const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vp-try");
test("synchronous start, argument passing and default alias", async () => {
  a.equal(v.default, v);
  let started = false;
  const r = v(
    (x, y) => {
      started = true;
      return x + y;
    },
    4,
    8,
  );
  a.equal(started, true);
  a.equal(await r, 12);
});
test("reject throws and thenable failures", async () => {
  const e = new Error("file");
  await a.rejects(
    v(() => {
      throw e;
    }),
    e,
  );
  await a.rejects(
    v(() => ({
      get then() {
        throw e;
      },
    })),
    e,
  );
  a.equal(await v(() => ({ then: (yes) => yes(12) })), 12);
});
