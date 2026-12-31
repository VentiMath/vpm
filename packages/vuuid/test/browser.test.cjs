"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { v4 } = require("vuuid/v4");
const uuid = require("vuuid");

test("the mock create helper generates missing IDs and preserves supplied IDs", async () => {
  const entry = await import("vuuid/v4");
  assert.equal(v4, entry.v4);
  assert.equal(v4, uuid.v4);
  const create = (data) => ({ ...data, id: data.id || v4() });
  const source = { title: "sample" };
  const first = create(source),
    second = create({ id: "" });
  assert.equal(uuid.version(first.id), 4);
  assert.equal(uuid.version(second.id), 4);
  assert.notEqual(first.id, second.id);
  assert.equal("id" in source, false);
  assert.equal(create({ id: "自分のID" }).id, "自分のID");
});

test("v4 snapshots a random buffer before writing overlapping output", () => {
  const b = Uint8Array.from({ length: 24 }, (_, n) => n);
  const saved = b.slice();
  let draws = 0;
  assert.equal(
    v4(
      {
        rng() {
          draws++;
          return b;
        },
      },
      b,
      5,
    ),
    b,
  );
  assert.equal(draws, 1);
  assert.equal(uuid.stringify(b, 5), "00010203-0405-4607-8809-0a0b0c0d0e0f");
  assert.deepEqual(b.slice(0, 5), saved.slice(0, 5));
  assert.deepEqual(b.slice(21), saved.slice(21));
});

test("full v1 timestamp fits the wire format, overflow cannot wrap or advance state", () => {
  const limit = (1n << 60n) - 1n;
  const ms = Number(limit / 10000n) - 12219292800000;
  const tick = Number(limit % 10000n);
  const node = [1, 2, 3, 4, 5, 6];
  assert.equal(
    uuid.v1({ msecs: ms, nsecs: tick - 1, clockseq: 1, node }),
    "fffffffe-ffff-1fff-8001-010203040506",
  );
  const buffer = new Uint8Array(16).fill(7);
  assert.throws(
    () => uuid.v1({ msecs: ms, nsecs: tick + 1, clockseq: 9, node }, buffer),
    RangeError,
  );
  assert.throws(
    () => uuid.v1({ msecs: ms + 1, nsecs: 0, clockseq: 9, node }),
    RangeError,
  );
  assert(buffer.every((n) => n === 7));
  assert.equal(
    uuid.v1({ msecs: ms, node }),
    "ffffffff-ffff-1fff-8001-010203040506",
  );
  assert.equal(
    uuid.v1({ msecs: -12219292800000, nsecs: 0, node }),
    "00000000-0000-1000-8002-010203040506",
  );
});

test("mixed-case round trips retain all bits and reject misplaced separators", () => {
  const input = "00112233-4455-4677-8899-AABbccDDeeFF";
  assert.equal(uuid.stringify(uuid.parse(input)), input.toLowerCase());
  for (const value of [
    input + "\n",
    input.replace("-", " "),
    input.replace("4677", "7677"),
    input.replace("8899", "0899"),
  ]) {
    assert.equal(uuid.validate(value), false);
    assert.throws(() => uuid.parse(value), TypeError);
  }
});

test("v1 encodes exact 100 ns ticks at word boundaries and across full dates", () => {
  const epoch = 12219292800000;
  const node = [1, 2, 3, 4, 5, 6];
  for (const msecs of [
    -epoch,
    -epoch + 4294967295,
    -epoch + 4294967296,
    -1,
    0,
    1,
    1700000000000,
    103072857660683,
  ]) {
    for (const nsecs of [0, 1, 9999]) {
      const id = uuid.v1({ node, clockseq: 0, msecs, nsecs });
      const [low, middle, high] = id.split("-");
      const actual = BigInt("0x" + high.slice(1) + middle + low);
      assert.equal(
        actual,
        (BigInt(msecs) + BigInt(epoch)) * 10000n + BigInt(nsecs),
      );
    }
  }
});
