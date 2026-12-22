const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("visobject");
test("cross-realm objects, arrays and subclasses", () => {
  const vm = require("node:vm");
  a.ok(v(vm.runInNewContext("({})")));
  a.ok(!v(vm.runInNewContext("[]")));
  a.ok(!v(new (class extends Array {})()));
  a.ok(v(new Uint8Array(2)));
  a.equal(v(null), false);
  a.equal(
    v(() => {}),
    false,
  );
});
test("does not read properties", () => {
  const obj = new Proxy(Object.create(null), {
    get() {
      throw new Error("unexpected read");
    },
  });
  a.ok(v(obj));
});
