const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vopen-draft-until");
test("success captures once and accepts plain values", async () => {
  let count = 0;
  const x = await v.until(() => ++count);
  a.deepEqual(x, { data: 1, error: null });
  a.equal(count, 1);
  a.equal(
    (
      await v.until(() => ({
        then(done) {
          done(3);
        },
      }))
    ).data,
    3,
  );
});
test("keeps sync throws and promise rejection identity", async () => {
  const e = new Error("lookup");
  a.equal(
    (
      await v.until(() => {
        throw e;
      })
    ).error,
    e,
  );
  a.equal((await v.until(() => Promise.reject(e))).error, e);
});
