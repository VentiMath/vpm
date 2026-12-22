"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("universalify"),
  v = require(directory("vuniversalify"));
async function work(api) {
  const f = api.fromCallback(function add(n, cb) {
      cb(null, n + this.x, 77);
    }),
    g = api.fromPromise(async function multiply(n) {
      return this.x * n;
    }),
    obj = { x: 6, f, g };
  const out = [f.name, g.name];
  for (let i = 0; i < 40; i++) {
    out.push(
      await obj.f(i),
      await obj.g(i),
      await new Promise((resolve) => obj.f(i, (...v) => resolve(v))),
      await new Promise((resolve) => obj.g(i, (...v) => resolve(v))),
    );
  }
  return out;
}
async function run() {
  for (const old of [ref, get("universalify-legacy")])
    a.deepEqual(await work(v), await work(old));
  require.cache[get.resolve("universalify")].exports = v;
  const json = get("jsonfile"),
    fs = require("node:fs"),
    tmp = fs.mkdtempSync(require("node:os").tmpdir() + "/vpm-json-");
  try {
    const f = tmp + "/capacitor.json",
      data = { platform: "ios", apps: [1, 2] };
    await json.writeFile(f, data);
    a.deepEqual(await json.readFile(f), data);
    a.deepEqual(
      await new Promise((res, rej) =>
        json.readFile(f, (err, x) => (err ? rej(err) : res(x))),
      ),
      data,
    );
    await a.rejects(json.readFile(f + ".missing"), { code: "ENOENT" });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
