"use strict";
const a = require("node:assert/strict"),
  { host, roots, compile, protobuf } = require("./protocol-host.cjs");
function sample(field, depth, seed) {
  if (field.message) {
    const d = field.message,
      child = d.fields[seed % d.fields.length];
    if (!child || depth >= 3) return {};
    return init(child, depth + 1, seed + 1);
  }
  if (field.enum)
    return field.enum.values[seed % field.enum.values.length].number;
  return {
    1: seed ? -0.375 : 0,
    8: !!seed,
    9: seed ? "café / 値 🌀".repeat(seed === 2 ? 40 : 1) : "",
    13: [0, 127, 128, 4294967295][seed % 4],
  }[field.scalar];
}
function init(f, depth, seed) {
  const v = sample(f, depth, seed);
  if (f.oneof) return { [f.oneof.localName]: { case: f.localName, value: v } };
  return {
    [f.localName]:
      f.fieldKind === "map"
        ? { foo: v, bar: v }
        : f.fieldKind === "list"
          ? [v, v]
          : v,
  };
}
async function run(root) {
  const before = host(root),
    after = host(root, [protobuf]);
  try {
    const reference = before.api(protobuf[0]),
      api = after.api(protobuf[0]),
      src = before.schema(),
      dest = after.schema();
    let messages = 0,
      enums = 0,
      probes = 0;
    for (const [name, d] of Object.entries(src)) {
      const other = dest[name];
      if (d.kind === "enum") {
        a.deepEqual(
          other.values.map((v) => [v.name, v.number]),
          d.values.map((v) => [v.name, v.number]),
        );
        enums++;
        continue;
      }
      if (d.kind !== "message") continue;
      messages++;
      a.equal(other.typeName, d.typeName);
      const shape = (s) =>
        s.fields.map((f) => [
          f.name,
          f.localName,
          f.number,
          f.fieldKind,
          f.oneof?.localName,
          f.message?.typeName,
          f.presence,
        ]);
      a.deepEqual(shape(other), shape(d));
      for (const data of [
        {},
        ...d.fields.flatMap((f) => [0, 1, 2, 3].map((i) => init(f, 0, i))),
      ]) {
        const m = reference.create(d, data),
          n = api.create(other, data);
        const label = name + " " + Object.keys(data);
        a.deepEqual(n, m, label);
        const x = reference.toBinary(d, m),
          y = api.toBinary(other, n);
        a.deepEqual([...x], [...y], label);
        a.deepEqual(
          api.fromBinary(other, x),
          reference.fromBinary(d, y),
          label,
        );
        probes++;
      }
    }
    a.ok(messages >= 35 && enums >= 6);
    a.deepEqual(await compile(after), await compile(before));
    console.log(
      before.api("./package.json").version,
      { messages, enums, probes },
      "sync/async, callbacks, multiplexing and recovery passed",
    );
  } finally {
    after.close();
    before.close();
  }
}
(async () => {
  for (const root of roots) await run(root);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
