"use strict";
const { local, batch } = require("./batch.cjs");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const { existsSync } = require("node:fs");
const assert = require("node:assert/strict");
const dir = process.argv[3];
const chain = process.argv[2] === "chain";
const tmp = process.argv[2] === "control" ? local("tmp") : candidate("vtmp");
let calls = 0,
  enables = 0,
  generated;
const download = {
  setGracefulCleanup() {
    enables++;
    tmp.setGracefulCleanup();
  },
  file(options, cb) {
    calls++;
    assert.deepEqual(options, { prefix: "jscodeshift", postfix: ".cjs" });
    tmp.file({ ...options, tmpdir: dir }, (e, name, fd, cleanup) => {
      assert.ifError(e);
      assert.ok(name.endsWith(".cjs"));
      generated = name;
      cb(e, name, fd, cleanup);
    });
  },
};
(async () => {
  let writes = 0;
  const result = await batch(
    chain ? candidate("vgraceful-fs") : local("graceful-fs"),
    chain ? candidate("vneo-async") : local("neo-async"),
    {
      download,
      atomic: chain
        ? (name, text, done) => {
            writes++;
            return candidate("vwrite-file-atomic")(name, text, done);
          }
        : undefined,
    },
  );
  if (chain) assert.equal(writes, 22);
  assert.equal(calls, 1);
  assert.equal(enables, 1);
  assert.ok(existsSync(generated));
  tmp.setGracefulCleanup();
  tmp.fileSync({
    tmpdir: dir,
    name: "keep",
    keep: true,
    discardDescriptor: true,
  });
  process.stdout.write(JSON.stringify(result));
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
