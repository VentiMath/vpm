"use strict";
const { Input, Output, checkDepth } = require("./wire.cjs");
const wire = { 1: 1, 8: 0, 9: 2, 11: 2, 13: 0, 14: 0 };
const defaults = { 1: 0, 8: false, 9: "", 13: 0, 14: 0 };
function put(obj, key, value) {
  if (key === "__proto__")
    Object.defineProperty(obj, key, {
      value,
      enumerable: true,
      configurable: true,
      writable: true,
    });
  else obj[key] = value;
}
function build(d, init, depth) {
  checkDepth(depth);
  if (init?.$typeName === d.typeName) return init;
  const result = { $typeName: d.typeName };
  for (const f of d.members) {
    const k = f.localName,
      v = init && Object.hasOwn(init, k) ? init[k] : undefined;
    if (f.kind === "oneof") {
      const member = d.field[v?.case];
      put(
        result,
        k,
        member?.oneof === f
          ? {
              case: v.case,
              value: member.message
                ? build(member.message, v.value, depth + 1)
                : v.value,
            }
          : { case: undefined },
      );
    } else if (f.fieldKind === "list") {
      put(
        result,
        k,
        v == null
          ? []
          : f.message
            ? Array.from(v, (x) => build(f.message, x, depth + 1))
            : Array.from(v),
      );
    } else if (f.fieldKind === "map") {
      const m = {};
      if (v)
        for (const name of Object.keys(v))
          put(m, name, build(f.message, v[name], depth + 1));
      put(result, k, m);
    } else if (v != null)
      put(result, k, f.message ? build(f.message, v, depth + 1) : v);
    else if (f.presence === 2) put(result, k, defaults[f.type]);
  }
  return result;
}
function create(schema, init) {
  return build(schema, init, 0);
}
function scalar(out, type, v) {
  switch (type) {
    case 1:
      if (typeof v !== "number") throw new TypeError("Expected a double");
      out.room(8);
      new DataView(out.buf.buffer).setFloat64(out.pos, v, true);
      out.pos += 8;
      break;
    case 9:
      out.text(v);
      break;
    case 8:
      out.uint(v ? 1 : 0);
      break;
    case 13:
    case 14: {
      const signed = type === 14;
      if (
        !Number.isInteger(v) ||
        v < (signed ? -2147483648 : 0) ||
        v > (signed ? 2147483647 : 4294967295)
      )
        throw new RangeError("Invalid protobuf integer");
      if (v < 0) {
        for (let i = 0; i < 9; i++) {
          out.room(1);
          out.buf[out.pos++] = 128 | (v & 127);
          v >>= 7;
        }
        out.uint(1);
      } else out.uint(v);
      break;
    }
  }
}
function writeOne(out, f, value, depth, unknown) {
  if (f.type === 11) {
    const start = out.begin();
    encode(f.message, value, out, depth + 1, unknown);
    out.end(start);
  } else scalar(out, f.type, value);
}
function encode(d, m, out, depth, unknown) {
  checkDepth(depth);
  for (const f of d.wireOrder) {
    const name = f.localName;
    let value;
    if (f.oneof) {
      const group = m[f.oneof.localName];
      if (group?.case !== name) continue;
      value = group.value;
    } else value = m[name];
    if (value == null || (f.presence === 2 && value === defaults[f.type]))
      continue;
    const tag = f.number * 8;
    if (f.fieldKind === "map") {
      for (const key of Object.keys(value)) {
        out.uint(tag + 2);
        const start = out.begin();
        out.uint(10);
        out.text(key);
        out.uint(18);
        writeOne(out, f, value[key], depth, unknown);
        out.end(start);
      }
    } else if (f.fieldKind === "list") {
      if (f.packed && value.length) {
        out.uint(tag + 2);
        const start = out.begin();
        for (const x of value) scalar(out, f.type, x);
        out.end(start);
      } else
        for (const x of value) {
          out.uint(tag + wire[f.type]);
          writeOne(out, f, x, depth, unknown);
        }
    } else {
      out.uint(tag + wire[f.type]);
      writeOne(out, f, value, depth, unknown);
    }
  }
  if (unknown && m.$unknown)
    for (const { no, wireType, data } of m.$unknown) {
      out.uint(no * 8 + wireType);
      out.append(data);
    }
}
function toBinary(d, m, options) {
  const out = new Output();
  encode(d, m, out, 0, options?.writeUnknownFields !== false);
  return out.buf.slice(0, out.pos);
}
function readScalar(r, type) {
  switch (type) {
    case 1: {
      // Color channels and numeric arguments share the same message view.
      const b = r.bytes;
      r.view ??= new DataView(b.buffer, b.byteOffset, b.byteLength);
      const value = r.view.getFloat64(r.pos, true);
      r.pos += 8;
      return value;
    }
    case 8:
      return r.uint(true) !== 0;
    case 9:
      return r.text();
    case 13:
      return r.uint();
    case 14:
      return r.uint(true) | 0;
  }
}
function decode(d, r, m, depth, unknown) {
  checkDepth(depth);
  m ??= create(d);
  while (r.more) {
    const tag = r.tag(),
      no = tag >>> 3,
      w = tag & 7,
      f = d.byNumber.get(no);
    if (!f) {
      const start = r.pos;
      r.skip(tag, depth);
      if (unknown)
        (m.$unknown ??= []).push({
          no,
          wireType: w,
          data: r.bytes.subarray(start, r.pos),
        });
      continue;
    }
    const key = f.localName,
      group = f.oneof && m[f.oneof.localName];
    if (w === 2 && f.fieldKind === "list" && wire[f.type] !== 2) {
      const packed = new Input(r.block());
      while (packed.more) m[key].push(readScalar(packed, f.type));
      continue;
    }
    if (w !== wire[f.type]) throw new RangeError("Unexpected wire type");
    if (f.fieldKind === "map") {
      const item = new Input(r.block());
      let name = "",
        v;
      while (item.more) {
        const t = item.tag();
        if (t === 10) name = item.text();
        else if (t === 18)
          v = decode(f.message, new Input(item.block()), v, depth + 1, unknown);
        else item.skip(t, depth + 1);
      }
      put(m[key], name, v ?? create(f.message));
      continue;
    }
    const old = group
      ? group.case === key
        ? group.value
        : undefined
      : f.fieldKind === "list"
        ? undefined
        : m[key];
    const v =
      f.type === 11
        ? decode(f.message, new Input(r.block()), old, depth + 1, unknown)
        : readScalar(r, f.type);
    if (group) {
      group.case = key;
      group.value = v;
    } else if (f.fieldKind === "list") m[key].push(v);
    else put(m, key, v);
  }
  return m;
}
function fromBinary(d, bytes, options) {
  return decode(
    d,
    new Input(bytes),
    undefined,
    0,
    options?.readUnknownFields !== false,
  );
}
module.exports = { create, fromBinary, toBinary };
