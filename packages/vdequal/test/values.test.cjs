"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { dequal } = require("vdequal");
const { dequal: lite } = require("vdequal/lite");

test("both named imports and require work", async () => {
  assert.equal((await import("vdequal")).dequal, dequal);
  assert.equal((await import("vdequal/lite")).dequal, lite);
});
for (const equal of [lite, dequal]) {
  const label = equal === lite ? "lite" : "full";
  test(
    label +
      " compares ARIA concepts with unordered keys and ordered constraints",
    () => {
      const first = {
        name: "input",
        attributes: [
          { name: "type", value: "search" },
          { name: "list", constraints: ["absent"] },
        ],
      };
      const copy = {
        attributes: [
          { value: "search", name: "type" },
          { constraints: ["absent"], name: "list" },
        ],
        name: "input",
      };
      assert(equal(first, copy));
      copy.attributes.reverse();
      assert(!equal(first, copy));
      copy.attributes.reverse();
      copy.attributes[0].value = "checkbox";
      assert(!equal(first, copy));
      assert(
        !equal({ name: "input" }, { name: "input", attributes: undefined }),
      );
      assert(!equal({ attributes: [] }, { attributes: { length: 0 } }));
    },
  );
  test(
    label +
      " uses only own enumerable string properties, including reserved names",
    () => {
      const record = JSON.parse(
        '{"hasOwnProperty":0,"__proto__":{"name":"type"},"constructor":{"id":1}}',
      );
      assert(equal(record, structuredClone(record)));
      assert(
        equal(
          Object.assign(Object.create(null), record),
          Object.assign(Object.create(null), record),
        ),
      );
      const hidden = Object.defineProperty({ extra: true }, "name", {
        value: "input",
      });
      assert(!equal({ name: "input" }, hidden));
      assert(!equal(hidden, { name: "input" }));
      const inherited = Object.create({
        get name() {
          throw Error("inherited getter");
        },
      });
      assert(!equal({ name: "input" }, inherited));
      assert(equal({ [Symbol("ignored")]: true }, {}));
    },
  );
  test(
    label + " respects class identity, array contents and scalar values",
    () => {
      class A {
        value = 3;
      }
      class B {
        value = 3;
      }
      assert(equal(new A(), new A()));
      assert(!equal(new A(), new B()));
      const cb = () => 1;
      assert(equal([null, NaN, -0, 2n, cb], [null, NaN, 0, 2n, cb]));
      assert(!equal(cb, () => 1));
      assert(!equal(true, 1));
      assert(!equal([1], [1, 2]));
      assert(equal(Array(1), [undefined]));
      assert(!equal(null, {}));
      assert(!equal({}, null));
      assert(!equal(NaN, "NaN"));
      assert(
        equal({ d: new Date(1), r: /ab/gi }, { r: /ab/gi, d: new Date(1) }),
      );
      assert(!equal(new Date("invalid"), new Date("invalid")));
      assert(!equal(/a/m, /a/g));
      assert(!equal(/a/g, /b/g));
    },
  );
}
test("structural matches consume each Set member exactly once", () => {
  const a = new Set([{}, {}]),
    b = new Set([{}, { x: 1 }]);
  assert(!dequal(a, b));
  assert(!dequal(b, a));
  assert(dequal(a, new Set([{}, {}])));
  assert(
    dequal(
      new Set([2, NaN, null, { a: [3] }]),
      new Set([null, { a: [3] }, NaN, 2]),
    ),
  );
});
test("a Map must contain the whole key/value pair, even for undefined", () => {
  assert(!dequal(new Map([[1, undefined]]), new Map([[2, undefined]])));
  const x = new Map([
      [{}, 1],
      [{}, 2],
    ]),
    y = new Map([
      [{}, 2],
      [{}, 1],
    ]);
  assert(dequal(x, y));
  assert(dequal(y, x));
  assert(
    !dequal(
      x,
      new Map([
        [{}, 1],
        [{}, 1],
      ]),
    ),
  );
  assert(
    dequal(
      new Map([
        [null, new Set([{}])],
        [3, 4],
      ]),
      new Map([
        [3, 4],
        [null, new Set([{}])],
      ]),
    ),
  );
  assert(!dequal(new Set([1]), new Map([[1, undefined]])));
});
test("binary comparisons respect types, offsets and visible bytes", () => {
  const a = Uint8Array.of(7, 1, 2, 8),
    b = Uint8Array.of(1, 2, 0);
  assert(dequal(a.subarray(1, 3), b.subarray(0, 2)));
  assert(!dequal(a.buffer, b.buffer));
  assert(dequal(a.buffer.slice(1, 3), b.buffer.slice(0, 2)));
  assert(dequal(new DataView(a.buffer, 1, 2), new DataView(b.buffer, 0, 2)));
  assert(!dequal(new DataView(a.buffer, 0, 2), new DataView(b.buffer, 0, 2)));
  assert(!dequal(a, new Int8Array(a)));
  assert(!dequal(Float32Array.of(NaN), Float32Array.of(NaN)));
});
