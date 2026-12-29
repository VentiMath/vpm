"use strict";
const test = require("node:test"),
  a = require("node:assert/strict");
const {
  List,
  OrderedMap,
  hash,
  is,
  isList,
  isOrderedMap,
} = require("vimmutable");
test("shared entry points and genuine collections", async () => {
  const api = await import("vimmutable");
  a.equal(api.List, List);
  const x = List([2]),
    y = OrderedMap({ key: x });
  a.equal(List(x), x);
  a.equal(OrderedMap(y), y);
  a.ok(
    isList(x) &&
      List.isList(x) &&
      OrderedMap.isOrderedMap(y) &&
      isOrderedMap(y),
  );
  a.equal(isList(Object.create(List.prototype)), false);
  a.ok(!isOrderedMap(new Map()));
});
test("list snapshots never expose storage to array or callback writes", () => {
  const input = ["ms", "px", "in"],
    v = List(input);
  input[0] = "d";
  v.toArray().splice(0);
  a.deepEqual(
    v
      .map((u, i, c) => {
        a.equal(c, v);
        return u + i;
      })
      .toArray(),
    ["ms0", "px1", "in2"],
  );
  a.equal(
    v.findIndex((x) => x === "px"),
    1,
  );
  a.equal(v.delete(1).push("cm").set(-1, "mm").join("*"), "ms*in*mm");
  a.equal(v.join("*"), "ms*px*in");
  a.equal(v.sort().join("/"), "in/ms/px");
  a.equal(v.delete(-4), v);
  a.throws(() => v.set(1000, "zz"), RangeError);
});
test("negative indexes, iterable inputs and stored undefined values", () => {
  const s = List(new Set(["one", undefined, 3]));
  a.ok(s.has(-2));
  a.equal(s.get(-2, 99), undefined);
  a.equal(s.get(-4, 99), 99);
  a.equal(s.get("01", "x"), "x");
  a.equal(s.get("1", "x"), undefined);
  a.deepEqual(
    [...s.entries()],
    [
      [0, "one"],
      [1, undefined],
      [2, 3],
    ],
  );
  a.equal(List().first("nothing"), "nothing");
  a.equal(
    s.reduce((n, x) => n + Number(x !== undefined), 0),
    2,
  );
});
class Token {
  constructor(n) {
    this.n = n;
  }
  equals(o) {
    return o instanceof Token && this.n === o.n;
  }
  hashCode() {
    return 17;
  }
}
test("collisions use value equality and overwrites retain iteration order", () => {
  const m = OrderedMap([
    [new Token(1), 3],
    [new Token(2), 5],
    [new Token(1), 7],
  ]);
  a.equal(m.size, 2);
  a.equal(m.get(new Token(2)), 5);
  const pair = m.entrySeq().get(-1);
  pair[1] = 9;
  m.toArray()[0][1] = 0;
  a.deepEqual([...m.values()], [7, 5]);
  a.equal(m.set(new Token(1), 2).delete(new Token(2)).get(new Token(1)), 2);
  a.equal(
    m.reduce((n, v, k) => n + v * k.n, 0),
    17,
  );
});
test("equal lists and ordered maps can serve as keys", () => {
  const x = List([new Token(5), NaN]),
    y = List([new Token(5), NaN]);
  a.ok(is(x, y));
  a.equal(hash(x), hash(y));
  const m = OrderedMap([
    [x, "first"],
    ["other", undefined],
  ]);
  a.equal(m.get(y), "first");
  a.ok(m.has("other"));
  a.equal(m.get("missing", "default"), "default");
  const eq = OrderedMap([
    [y, "first"],
    ["other", undefined],
  ]);
  a.ok(m.equals(eq));
  a.equal(hash(m), hash(eq));
  a.ok(!m.equals(OrderedMap([...eq].reverse())));
});
test("numbers, booleans, null and object identity", () => {
  const obj = Object.freeze({ x: "a" });
  a.ok(is(-0, 0) && is(NaN, NaN));
  a.equal(hash(-0), hash(0));
  a.equal(hash(true) ^ hash(false), 1);
  a.notEqual(hash(null), hash(undefined));
  a.equal(hash(obj), hash(obj));
  a.equal(OrderedMap([[obj, 1]]).get({ x: "a" }), undefined);
  a.equal(OrderedMap([[new Date(200), 1]]).get(new Date(200)), 1);
  a.throws(() => OrderedMap([123]), TypeError);
});
