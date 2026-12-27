"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const ini = require("vini");
test("named and default imports, and the native-run aliases", async () => {
  const esm = await import("vini");
  assert.equal(esm.default, ini);
  assert.equal(esm.stringify, ini.encode);
  assert.equal(ini.parse, ini.decode);
  assert.equal(ini.stringify, ini.encode);
});
test("dot keys and numeric settings stay literal, including a BOM and mixed newlines", () => {
  const obj = ini.decode(
    "\ufeffavd.ini.encoding=UTF-8\r\nhw.lcd.width = 01080\rhw.lcd.height=2400\nhw.gpu.enabled=yes\nuser.mode=false\nfoo\n;skip=x\n#comment\nempty=\nnullish=null\n",
  );
  assert.equal(Object.getPrototypeOf(obj), null);
  assert.deepEqual(
    { ...obj },
    {
      "avd.ini.encoding": "UTF-8",
      "hw.lcd.width": "01080",
      "hw.lcd.height": "2400",
      "hw.gpu.enabled": "yes",
      "user.mode": false,
      foo: true,
      empty: "",
      nullish: null,
    },
  );
});
test("round trip network paths, escaped comments, quotes and values with spaces", () => {
  for (const value of [
    "\\\\server\\folder\\device",
    "C:\\#demo\\path",
    "C:\\;alt\\test",
    "path\\",
    "a=b",
    "  Device  ",
    "'demo'",
    "a; b # c",
    "[fold]",
    "a\nb",
    "設定 🖋️",
  ]) {
    assert.equal(ini.decode(ini.encode({ path: value })).path, value);
    assert.equal(ini.unsafe(ini.safe(value)), value);
  }
  assert.equal(ini.parse("name=Demo \\#1\\; 5  # comment").name, "Demo #1; 5");
  assert.equal(ini.parse("expression=x=1").expression, "x=1");
});
test("nested sections separate literal dots, repeated keys and arrays", () => {
  const cfg = ini.parse(
    "item=a\nitem=b\nitem[]=c\n[device.hw]\nk=2\n[device\\.hw]\nk=3\n",
  );
  assert.deepEqual(cfg.item, ["b", "c"]);
  assert.equal(cfg.device.hw.k, "2");
  assert.equal(cfg["device.hw"].k, "3");
  assert.deepEqual(ini.parse(ini.stringify(cfg)), cfg);
  const s = ini.parse("[a]\nx=1\nx=2\n[b]\nx=3", { bracketedArray: false });
  assert.deepEqual(s.a.x, ["1", "2"]);
  assert.equal(s.b.x, "3");
});
test("formatting works without mutating options", () => {
  const opts = Object.freeze({
    sort: true,
    section: "phone",
    newline: true,
    platform: "win32",
    align: true,
  });
  assert.equal(
    ini.encode({ name: "Demo", id: 4 }, opts),
    "[phone]\r\n\r\nid   = 4\r\nname = Demo\r\n",
  );
  assert.equal(
    ini.encode(
      { tag: ["a", "b"] },
      { bracketedArray: false, platform: "linux" },
    ),
    "tag=a\ntag=b\n",
  );
});
test("own keys only, no special section inheritance, reject cycles", () => {
  const input = ini.parse(
    "constructor=value\n__proto__=bad\n[x.__proto__]\nignored=1\n[ok]\ntoString=y\n",
  );
  assert.equal(input.constructor, "value");
  assert.equal(input.__proto__, undefined);
  assert.equal(input.ignored, undefined);
  assert.equal(input.ok.toString, "y");
  assert.equal(Object.getPrototypeOf(input.ok), null);
  const record = Object.assign(Object.create({ extra: "n" }), { id: "2" });
  assert.equal(ini.encode(record, { platform: "linux" }), "id=2\n");
  record.self = record;
  assert.throws(() => ini.encode(record), /Circular/);
});
