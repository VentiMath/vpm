"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const clone = require("vclone-deep");

test("require and import agree and callbacks retain identity", async () => {
  assert.equal((await import("vclone-deep")).default, clone);
  const fn = () => 1,
    plugin = async () => {};
  const opts = {
    presets: [[fn, { targets: { node: true } }]],
    plugins: [plugin],
    ignore: [/src/gi],
  };
  opts.ignore[0].lastIndex = 9;
  const copy = clone(opts);
  assert.deepEqual(copy, opts);
  assert.equal(copy.plugins[0], plugin);
  assert.equal(copy.presets[0][0], fn);
  assert.equal(copy.ignore[0].lastIndex, 9);
  copy.presets[0][1].targets.node = false;
  copy.ignore[0].lastIndex = 0;
  copy.plugins.push(fn);
  assert.equal(opts.presets[0][1].targets.node, true);
  assert.equal(opts.ignore[0].lastIndex, 9);
  assert.equal(opts.plugins.length, 1);
});

test("repeated inputs are independent copies, back edges stay local", () => {
  const shared = { config: {} };
  shared.config.parent = shared;
  const original = [shared, shared];
  original.push(original);
  const copy = clone(original);
  assert.equal(copy[2], copy);
  assert.notEqual(copy[0], shared);
  assert.notEqual(copy[0], copy[1]);
  for (let i = 0; i < 2; i++) assert.equal(copy[i].config.parent, copy[i]);
  copy[0].config.value = "first";
  assert.equal(copy[1].config.value, undefined);
});

test("deeply nested records and arrays do not consume the JS call stack", () => {
  let source = { flag: true };
  for (let i = 0; i < 12000; i++) source = { next: [source] };
  let copy = clone(source);
  for (let i = 0; i < 12000; i++) {
    assert.notEqual(copy, source);
    source = source.next[0];
    copy = copy.next[0];
  }
  assert.equal(copy.flag, true);
});

test("records from another realm preserve their base prototype and inherited options", () => {
  const source = runInNewContext(
    "Object.assign(Object.create({ nested: { active: true } }), { name:'worker' })",
  );
  const copy = clone(source);
  assert.equal(Object.getPrototypeOf(copy), source.constructor.prototype);
  assert.ok(Object.hasOwn(copy, "nested"));
  assert.notEqual(copy.nested, source.nested);
  assert.equal(copy.name, "worker");
  const input = Object.create({
    get nested() {
      return { value: 1 };
    },
  });
  assert.deepEqual(clone(input), { nested: { value: 1 } });
});

test("copy special field names as data and read enumerable values once", () => {
  const args = JSON.parse(
    '{"__proto__":{"local":true},"toString":{"message":"own"}}',
  );
  let reads = 0;
  Object.defineProperty(args, "extra", {
    get() {
      reads++;
      return { flag: true };
    },
    enumerable: true,
  });
  Object.defineProperty(args, "hidden", {
    get() {
      throw Error("hidden");
    },
  });
  const copy = clone(args);
  assert.equal(reads, 1);
  assert.equal(Object.getPrototypeOf(copy), Object.prototype);
  assert.ok(Object.hasOwn(copy, "__proto__"));
  assert.equal(copy.local, undefined);
  assert.notEqual(copy.__proto__, args.__proto__);
  assert.deepEqual(copy.__proto__, { local: true });
  assert.notEqual(copy.toString, args.toString);
});

test("sparse arrays distinguish holes from undefined and bypass user constructors", () => {
  for (const length of [7, 1000000]) {
    const input = new Array(length);
    input[1] = undefined;
    input[length - 1] = { value: 2 };
    Object.defineProperty(input, "constructor", {
      get() {
        throw Error("constructor");
      },
    });
    const copy = clone(input);
    assert.equal(copy.length, length);
    assert.deepEqual(Object.keys(copy), ["1", String(length - 1)]);
    assert.notEqual(copy[length - 1], input[length - 1]);
    assert.equal(copy[length - 1].value, 2);
  }
});

test("preserve plugin instances, null dictionaries and accessor constructors by default", () => {
  let calls = 0;
  class Plugin {
    constructor() {
      this.data = {};
      calls++;
    }
    isPrototypeOf() {
      return true;
    }
  }
  const plugin = new Plugin(),
    dict = Object.create(null);
  const accessor = Object.defineProperty({}, "constructor", {
    get() {
      throw Error("read");
    },
  });
  const copy = clone({ plugin, dict, accessor });
  assert.equal(copy.plugin, plugin);
  assert.equal(copy.dict, dict);
  assert.equal(copy.accessor, accessor);
  const explicit = clone(plugin, true);
  assert.ok(explicit instanceof Plugin);
  assert.notEqual(explicit.data, plugin.data);
  assert.equal(calls, 1);
});

test("custom object handler controls replacement and thrown errors propagate", () => {
  const data = [{ one: { two: true } }, new (class Example {})(), /x/];
  const calls = [];
  const copy = clone(data, (x) => calls.push(x));
  assert.deepEqual(calls, data.slice(0, 2));
  assert.deepEqual(copy, [1, 2, /x/]);
  assert.throws(
    () =>
      clone(data, () => {
        throw Error("bad plugin");
      }),
    /bad plugin/,
  );
  assert.deepEqual(clone(data), data);
});

test("special values use the shallow leaf policy", () => {
  const entry = {},
    token = Symbol();
  const input = {
    token,
    set: new Set([entry]),
    map: new Map([[entry, entry]]),
    date: new Date(1),
    pattern: /q/g,
    buffer: Buffer.from([3]),
  };
  const copy = clone(input);
  assert.equal(copy.token, token);
  assert.notEqual(copy.map, input.map);
  assert.equal(copy.map.get(entry), entry);
  assert.ok(copy.set.has(entry));
  assert.notEqual(copy.date, input.date);
  copy.buffer[0] = 7;
  assert.equal(input.buffer[0], 3);
});

test("cycles across the traversal boundary reconnect to the correct ancestor", () => {
  for (const length of [31, 32, 33, 80]) {
    const source = {};
    let end = source;
    for (let i = 0; i < length; i++) end = end.next = {};
    const shared = { mark: true };
    end.array = [source, end, shared, shared];
    end.array.push(end.array);
    end.last = JSON.parse('{"__proto__":{"x":1}}');
    const copy = clone(source);
    let cursor = copy;
    for (let i = 0; i < length; i++) cursor = cursor.next;
    assert.equal(cursor.array[0], copy);
    assert.equal(cursor.array[1], cursor);
    assert.notEqual(cursor.array[2], cursor.array[3]);
    assert.notEqual(cursor.array[3], shared);
    assert.equal(cursor.array[4], cursor.array);
    assert.ok(Object.hasOwn(cursor.last, "__proto__"));
    assert.equal(cursor.last.x, undefined);
  }
});
