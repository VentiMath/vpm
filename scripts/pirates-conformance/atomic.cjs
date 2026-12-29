"use strict";
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const { createRequire } = require("node:module");
const { join, resolve } = require("node:path");
const { tmpdir } = require("node:os");
const assert = require("node:assert/strict");
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const { local, batch } = require("./batch.cjs");
const write = candidate("vwrite-file-atomic"),
  control = local("write-file-atomic");
const pkg = process.env.VPM_LEAF_INSTALL
  ? join(process.env.VPM_LEAF_INSTALL, "node_modules", "vwrite-file-atomic")
  : resolve(__dirname, "../../packages/vwrite-file-atomic");
const from = createRequire(join(pkg, "package.json"));
const meta = from("./package.json");
assert.deepEqual(meta.dependencies, { "vsignal-exit": "4.1.0" });
assert.deepEqual(from("vsignal-exit/package.json").dependencies ?? {}, {});
if (process.env.VPM_LEAF_INSTALL)
  assert.equal(
    fs.existsSync(
      join(process.env.VPM_LEAF_INSTALL, "node_modules", "imurmurhash"),
    ),
    false,
  );

function chain(side) {
  const dir = fs.mkdtempSync(join(tmpdir(), "vpm-transform-chain-"));
  try {
    const result = JSON.parse(
      execFileSync(
        process.execPath,
        [join(__dirname, "temp-worker.cjs"), side, dir],
        { encoding: "utf8", timeout: 30000 },
      ),
    );
    assert.deepEqual(fs.readdirSync(dir), ["keep"]);
    return result;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
async function compare(writer, dir) {
  const name = join(dir, "file");
  const values = [];
  for (const data of [
    "",
    "π 🧮",
    "x".repeat(65537),
    Buffer.from([0, 2, 255]),
    Uint8Array.of(9, 8, 7).subarray(1),
  ]) {
    writer.sync(name, data);
    assert.deepEqual(fs.readFileSync(name), Buffer.from(data));
    await new Promise((yes, no) =>
      writer(name, data, (error) => (error ? no(error) : yes())),
    );
    assert.deepEqual(fs.readFileSync(name), Buffer.from(data));
  }
  await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      writer(name, "job" + i, {
        fsync: false,
        tmpfileCreated(stage) {
          assert.ok(fs.existsSync(stage));
          values.push(fs.readFileSync(name, "hex"));
        },
      }),
    ),
  );
  assert.equal(fs.readFileSync(name, "utf8"), "job19");
  assert.equal(values.length, 20);
  return values;
}
async function changes(writer, dir) {
  const name = join(dir, "snapshot");
  const input = Buffer.from("before");
  const writing = writer(name, input);
  input.fill(0);
  await writing;
  const long = join(dir, "l".repeat(255));
  fs.writeFileSync(long, "old");
  try {
    await writer(long, "updated");
  } catch (e) {
    assert.equal(e.code, "ENAMETOOLONG");
  }
  return [fs.readFileSync(name, "utf8"), fs.readFileSync(long, "utf8")];
}

async function reserve(dir) {
  const a = join(dir, ".vpm-taken");
  fs.writeFileSync(a, "existing");
  for (const sync of [true, false]) {
    let calls = 0;
    const chosen = rebind(from.resolve("."), {
      "node:crypto": { randomUUID: () => (++calls === 1 ? "taken" : "free") },
    });
    const destination = join(dir, "reserved");
    if (sync) chosen.sync(destination, "ok");
    else await chosen(destination, "ok");
    assert.equal(calls, 2);
    assert.equal(fs.readFileSync(a, "utf8"), "existing");
    assert.equal(fs.readFileSync(destination, "utf8"), "ok");
  }
}

(async () => {
  const expected = await batch(local("graceful-fs"), local("neo-async"));
  let writes = 0;
  const actual = await batch(local("graceful-fs"), local("neo-async"), {
    atomic(...args) {
      writes++;
      return write(...args);
    },
  });
  assert.equal(writes, 22);
  assert.deepEqual(actual, expected);
  const remote = chain("control");
  assert.deepEqual(remote.summary, expected.summary);
  assert.deepEqual(chain("chain"), remote);
  console.log(
    "All 22 rewrites matched with only the writer swapped and with all four VPM packages.",
  );
  const dir = fs.mkdtempSync(join(tmpdir(), "vpm-writer-"));
  try {
    assert.deepEqual(await compare(write, dir), await compare(control, dir));
    if (process.platform !== "win32") {
      assert.deepEqual(await changes(control, dir), ["\0".repeat(6), "old"]);
      assert.deepEqual(await changes(write, dir), ["before", "updated"]);
    }
    await reserve(dir);
    for (const method of ["sync", "async"]) {
      const file = join(dir, "stopped");
      fs.writeFileSync(file, "still here");
      const before = fs.readdirSync(dir).sort();
      execFileSync(
        process.execPath,
        [
          "-e",
          `
   const write=require(${JSON.stringify(pkg)});
   const run=${method === "sync" ? "write.sync" : "write"};
   run(${JSON.stringify(file)},"next",{tmpfileCreated(){process.exit(0)}});
   `,
        ],
        { encoding: "utf8", timeout: 15000 },
      );
      assert.equal(fs.readFileSync(file, "utf8"), "still here");
      assert.deepEqual(fs.readdirSync(dir).sort(), before);
    }
    console.log(
      "Content, order, collision, input snapshot, basename limit and exit cleanup checked. No imurmurhash dependency.",
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
