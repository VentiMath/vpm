"use strict";
const { Input, checkDepth } = require("./wire.cjs");
// Only the descriptor fields needed to link standalone proto3 files are decoded.
// Keep repeated metadata in wire order: the generated code indexes into it.
function metadata(bytes) {
  const r = new Input(bytes),
    fields = new Map();
  while (r.more) {
    const tag = r.tag(),
      n = tag >>> 3,
      w = tag & 7;
    if (w !== 0 && w !== 2) {
      r.skip(tag);
      continue;
    }
    if (!fields.has(n)) fields.set(n, []);
    fields.get(n).push(w === 0 ? r.uint(true) : r.block());
  }
  return {
    all(n) {
      return fields.get(n) || [];
    },
    num(n) {
      return fields.get(n)?.at(-1);
    },
    text(n) {
      const b = this.num(n);
      return b ? Buffer.from(b).toString("utf8") : "";
    },
  };
}
function local(s) {
  return s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
}
function fileDesc(encoded) {
  const proto = metadata(Buffer.from(encoded, "base64"));
  if (proto.text(12) !== "proto3" || proto.all(3).length)
    throw new Error("Expected a standalone proto3 file");
  const file = {
    kind: "file",
    name: proto.text(1).replace(/\.proto$/, ""),
    dependencies: [],
    messages: [],
    enums: [],
  };
  const symbols = new Map(),
    pending = [];
  function declare(bytes, parent, kind, depth) {
    checkDepth(depth);
    const info = metadata(bytes),
      name = info.text(1),
      namespace = parent?.typeName || proto.text(2),
      typeName = namespace ? namespace + "." + name : name;
    const d = { kind, name, typeName, file, parent };
    if (symbols.has("." + typeName)) throw new Error("Duplicate protobuf type");
    symbols.set("." + typeName, d);
    if (kind === "enum") {
      d.value = {};
      d.values = info.all(2).map((b) => {
        const m = metadata(b);
        const name = m.text(1),
          number = m.num(2) | 0;
        const v = {
          kind: "enum_value",
          parent: d,
          name,
          localName: name,
          number,
        };
        d.value[number] ??= v;
        return v;
      });
      return d;
    }
    d.mapEntry = !!(info.num(7) && metadata(info.num(7)).num(7));
    d.fields = [];
    d.field = Object.create(null);
    d.byNumber = new Map();
    d.nestedMessages = info
      .all(3)
      .map((b) => declare(b, d, "message", depth + 1))
      .filter((x) => !x.mapEntry);
    d.nestedEnums = info.all(4).map((b) => declare(b, d, "enum", depth + 1));
    pending.push([d, info]);
    return d;
  }
  file.messages = proto.all(4).map((b) => declare(b, undefined, "message", 0));
  file.enums = proto.all(5).map((b) => declare(b, undefined, "enum", 0));
  for (const [d, info] of pending) {
    const groups = info.all(8).map((b) => {
      const name = metadata(b).text(1);
      return {
        kind: "oneof",
        name,
        localName: local(name),
        parent: d,
        fields: [],
      };
    });
    d.members = [];
    for (const raw of info.all(2)) {
      const field = metadata(raw),
        name = field.text(1),
        number = field.num(3),
        type = field.num(5);
      const repeated = field.num(4) === 3,
        optional = field.num(17),
        oneof = optional ? undefined : groups[field.num(9)];
      const target = symbols.get(field.text(6)),
        kind = type === 11 ? "message" : type === 14 ? "enum" : "scalar";
      if (kind !== "scalar" && target?.kind !== kind)
        throw new Error("Unknown field type " + field.text(6));
      if (![1, 8, 9, 11, 13, 14].includes(type))
        throw new Error("Unsupported protobuf type " + type);
      const f = {
        kind: "field",
        parent: d,
        name,
        number,
        localName: local(name),
        type,
        fieldKind: kind,
        oneof,
        presence: !repeated && (oneof || optional || type === 11) ? 1 : 2,
      };
      f[kind] = kind === "scalar" ? type : target;
      if (repeated) {
        if (target?.mapEntry) {
          if (target.fields[0]?.type !== 9 || target.fields[1]?.type !== 11)
            throw new Error("Expected string to message map");
          f.fieldKind = "map";
          f.mapKey = 9;
          f.mapKind = "message";
          f.message = target.fields[1].message;
        } else {
          f.fieldKind = "list";
          f.listKind = kind;
          f.packed =
            type !== 9 &&
            type !== 11 &&
            (!field.num(8) || metadata(field.num(8)).num(2) !== 0);
        }
      }
      if (
        !number ||
        number > 0x1fffffff ||
        d.byNumber.has(number) ||
        Object.hasOwn(d.field, f.localName)
      )
        throw new Error("Invalid or duplicate protobuf field");
      if (!oneof || !oneof.fields.length) d.members.push(oneof || f);
      if (oneof) oneof.fields.push(f);
      d.fields.push(f);
      d.field[f.localName] = f;
      d.byNumber.set(number, f);
    }
    d.wireOrder = d.fields.slice().sort((a, b) => a.number - b.number);
    d.oneofs = groups.filter((g) => g.fields.length);
  }
  return file;
}
function messageDesc(file, i, ...indices) {
  let d = file.messages[i];
  for (const n of indices) d = d?.nestedMessages[n];
  if (!d) throw new RangeError("Unknown message index");
  return d;
}
function enumDesc(file, ...indices) {
  const i = indices.pop(),
    d = indices.length
      ? messageDesc(file, ...indices).nestedEnums[i]
      : file.enums[i];
  if (!d) throw new RangeError("Unknown enum index");
  return d;
}
module.exports = { fileDesc, messageDesc, enumDesc };
