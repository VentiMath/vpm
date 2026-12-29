"use strict";
const { execFileSync } = require("node:child_process");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const fs = require("node:fs");
const { local } = require("./batch.cjs");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const assert = require("node:assert/strict");
function check(side) {
  const dir = fs.mkdtempSync(join(tmpdir(), "vpm-temp-caller-"));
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
assert.deepEqual(check("vpm"), check("control"));
console.log(
  "Downloaded transform, 24-file batch, caller close, exit cleanup and opt-out matched",
);
function ownership(tmp) {
  const dir = fs.mkdtempSync(join(tmpdir(), "vpm-ownership-"));
  try {
    const x = tmp.fileSync({ tmpdir: dir });
    fs.closeSync(x.fd);
    const replacement = fs.openSync(join(dir, "next"), "wx");
    const reused = replacement === x.fd;
    let preserved = false;
    try {
      x.removeCallback();
      fs.fstatSync(replacement);
      preserved = true;
    } catch (e) {
      if (e.code !== "EBADF") throw e;
    } finally {
      if (preserved) fs.closeSync(replacement);
    }
    const y = tmp.fileSync({ tmpdir: dir });
    fs.renameSync(y.name, join(dir, "moved"));
    fs.writeFileSync(y.name, "new");
    y.removeCallback();
    return { reused, preserved, path: fs.existsSync(y.name) };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
const before = ownership(local("tmp")),
  after = ownership(candidate("vtmp"));
if (before.reused) assert.equal(before.preserved, false);
assert.equal(before.path, false);
assert.ok(after.preserved && after.path);
console.log("Descriptor and path ownership", before, after);
