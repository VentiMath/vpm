const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vuniversalify");
test("promises preserve identity and callbacks receive errors once", async () => {
  const p = Promise.resolve(3);
  a.equal(v.fromPromise(() => p)(), p);
  const failure = new Error("read");
  await a.rejects(
    v.fromCallback(() => {
      throw failure;
    })(),
    failure,
  );
  const e = await new Promise((done) =>
    v.fromPromise(async () => {
      throw failure;
    })(done),
  );
  a.equal(e, failure);
});
test("receiver and arity", async () => {
  const obj = {
    val: 2,
    fn: v.fromCallback(function read(x, cb) {
      cb(null, this.val + x, "extra");
    }),
  };
  a.equal(obj.fn.name, "read");
  a.equal(await obj.fn(3), 5);
  a.equal(
    obj.fn(4, (e, n) => a.equal(n, 6)),
    undefined,
  );
});
