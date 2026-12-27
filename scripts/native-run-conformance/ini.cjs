"use strict";
const path = require("node:path"),
  assert = require("node:assert/strict");
const { candidate, discovery } = require("./fixture.cjs");
const { index, base, config } = require("./settings.cjs");
const api = candidate("vini"),
  pinned = require("ini"),
  latest = require("ini-current");
const deviceNames = [
  "Demo Phone",
  "Tablette été",
  "測試 📲",
  "Screen #2",
  "  Compact  ",
  "Tablet; Large",
  "A=B",
  "A.B",
];
const samples = [
  index,
  base,
  config,
  { emulator: { name: "Pixel", hardware: { size: 20 } } },
  { "skin.name": "Pixel", image: ["a", "b"] },
  { item: true, count: 4, empty: "", value: null },
];
for (const name of deviceNames)
  for (const width of ["0800", "1080", "2160"])
    for (const folder of [
      "/example/sdk/avd/",
      "C:\\Users\\Demo\\.android\\avd\\",
    ]) {
      samples.push({
        ...base,
        "hw.lcd.width": width,
        "avd.ini.displayname": name,
        "image.sysdir.1": folder + "Images",
      });
    }
let comparisons = 0;
for (const ref of [pinned, latest]) {
  for (const value of samples)
    for (const options of [
      {},
      { whitespace: true },
      { sort: true, platform: "win32" },
      { align: true, newline: true, section: "device" },
    ]) {
      const text = ref.encode(value, { ...options });
      assert.equal(api.encode(value, { ...options }), text);
      assert.deepEqual(api.decode(text), ref.decode(text));
      comparisons++;
    }
  for (const text of [
    "# comment\r\navd.ini.encoding=UTF-8\r\ntarget=android-36\r\n",
    "\ufeffpath.rel=avd/Tablet.avd\nhw.lcd.density=0004\rflag\n",
    "screen.name=Test \\#1\\; Example # ignored\nempty= \nflag=true\nmode=no\nx=null",
    "name='A ; B'\npath=C:\\Android\\sdk\\\narg=a=b=42\n",
    "[device]\nid=1\nid=2\n[device.hw]\nkeys[]=a\nkeys[]=b\n",
  ])
    assert.deepEqual(api.decode(text), ref.decode(text));
  for (const value of [
    "\\\\server\\AVD\\example",
    "C:\\Devices\\#2\\Demo",
    "name\\;literal",
  ]) {
    const bad = ref.decode(ref.encode({ path: value })).path;
    assert.notEqual(bad, value);
    const fixed = api.encode({ path: value });
    assert.equal(ref.decode(fixed).path, value);
    assert.equal(api.decode(fixed).path, value);
  }
}
async function run(lib) {
  const dir = path.resolve("virtual-avd-home"),
    files = new Map();
  for (let i = 0; i < deviceNames.length; i++) {
    const filename = "device_" + i;
    const basePath = path.join(dir, filename + ".avd");
    files.set(
      path.join(dir, filename + ".ini"),
      pinned.encode({
        ...index,
        path: basePath,
        target: "android-" + (28 + i),
      }),
    );
    const opts = { ...base, "avd.ini.displayname": deviceNames[i] };
    if (i === 2) delete opts["avd.ini.displayname"];
    if (i === 3) delete opts["hw.lcd.density"];
    files.set(path.join(basePath, "config.ini"), pinned.encode(opts));
  }
  files.set(path.join(dir, "invalid.ini"), "target=android-35\n");
  files.set(
    path.join(dir, "missing.ini"),
    pinned.encode({ ...index, path: path.join(dir, "missing.avd") }),
  );
  const io = {
    readdir: async (d) =>
      [...files.keys()]
        .filter((f) => path.dirname(f) === d)
        .map((f) => path.basename(f))
        .concat(["other.txt"]),
    readFile: async (f) => {
      if (!files.has(f)) throw Error("missing fixture");
      return files.get(f);
    },
    writeFile: async (f, text) => files.set(f, text),
  };
  const { avds, helpers } = discovery(lib, io);
  const installed = await avds.getInstalledAVDs({ avdHome: dir });
  assert.equal(installed.length, deviceNames.length);
  assert.equal(installed[2].name, "device 2");
  assert.equal(installed[3].screenDPI, null);
  assert.equal(installed[0].screenWidth, 1080);
  await helpers.writeINI("sample", config);
  return [installed, files.get("sample")];
}
(async () => {
  const actual = await run(api);
  for (const lib of [pinned, latest]) assert.deepEqual(actual, await run(lib));
  console.log(
    comparisons,
    "INI comparisons, 10 virtual device records and three reversible path fixes passed",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
