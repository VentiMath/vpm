"use strict";
const test = require("node:test"),
  a = require("node:assert/strict");
const assign = require("vbabel-runtime/helpers/extends"),
  rest = require("vbabel-runtime/helpers/objectWithoutPropertiesLoose");
test("the picker and common entry points resolve the same helpers", async () => {
  const root = require("vbabel-runtime");
  for (const name of ["extends", "objectWithoutPropertiesLoose"]) {
    const fn = root[name];
    a.equal(fn.default, fn);
    a.equal(fn.__esModule, true);
    a.equal((await import("vbabel-runtime/helpers/" + name)).default, fn);
    a.equal((await import("vbabel-runtime/helpers/esm/" + name)).default, fn);
  }
  a.notEqual(assign, Object.assign);
});
test("extend preserves target identity, order, symbols and accessor behavior", () => {
  const id = Symbol("id"),
    events = [];
  const target = {
    set label(v) {
      events.push(v);
    },
  };
  const out = assign(target, { label: "date", value: 1 }, undefined, null, {
    label: "time",
    value: 2,
    [id]: 8,
  });
  a.equal(out, target);
  a.equal(out.value, 2);
  a.equal(out[id], 8);
  a.deepEqual(events, ["date", "time"]);
  a.throws(() => assign(null, { x: 1 }), TypeError);
  a.throws(() => assign(Object.freeze({}), { value: 2 }), TypeError);
});
test("rest excludes before reading getters and never forwards inherited, hidden or symbol props", () => {
  let reads = 0;
  const source = {
    __proto__: { bad: 1 },
    get value() {
      throw Error("omitted");
    },
    get label() {
      reads++;
      return "Day";
    },
    [Symbol("internal")]: true,
  };
  Object.defineProperty(source, "hidden", { value: 1 });
  a.deepEqual(rest(source, ["value", "value"]), { label: "Day" });
  a.equal(reads, 1);
  a.throws(() => rest(source, []), /omitted/);
});
test("rest handles a special property name without changing the result prototype", () => {
  const source = JSON.parse('{"__proto__":{"value":3},"name":"event"}');
  const result = rest(source, []);
  a.equal(Object.getPrototypeOf(result), Object.prototype);
  a.equal(Object.hasOwn(result, "__proto__"), true);
  a.deepEqual(result, source);
  a.deepEqual(rest(source, ["__proto__"]), { name: "event" });
});
test("nullish sources, string indices and deleted fields", () => {
  a.deepEqual(rest(null, []), {});
  a.deepEqual(rest(undefined, []), {});
  a.deepEqual(rest("abc", ["1"]), { 0: "a", 2: "c" });
  const input = {
    get name() {
      delete this.value;
      return "label";
    },
    value: 1,
  };
  a.deepEqual(rest(input, []), { name: "label" });
});
