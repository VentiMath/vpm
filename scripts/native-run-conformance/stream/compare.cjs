"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path"),
  { EventEmitter } = require("node:events"),
  { PassThrough } = require("node:stream");
const { candidate, rebind } = require("../fixture.cjs");
const tools = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules",
);
const own = candidate("vionic-utils-stream"),
  control = require(path.join(tools, "@ionic/utils-stream"));
function compareBytes() {
  let operations = 0;
  for (const allocSize of [1, 32, 8192]) {
    const opts = { allocSize, growSize: 32 };
    const x = new own.WritableStreamBuffer(opts),
      y = new control.WritableStreamBuffer(opts);
    let seed = 325;
    function next() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed;
    }
    for (let i = 0; i < 1024; i++) {
      if (i % 4 !== 3) {
        const b = Buffer.alloc(next() % 258, (i + 1) & 255);
        const chunk = i % 9 === 0 ? "拷貝 📱\n" : b;
        x.write(chunk);
        y.write(chunk);
        b.fill(0);
      } else {
        const n = next() % (x.size + 1);
        assert.deepEqual(x.consume(n), y.consume(n));
      }
      assert.equal(x.size, y.size);
      operations++;
    }
    assert.deepEqual(x.consume(), y.consume());
  }
  const x = new own.WritableStreamBuffer(),
    y = new control.WritableStreamBuffer();
  x.write("abcd");
  y.write("abcd");
  assert.equal(y.consume(5).length, 5);
  assert.equal(y.size, -1);
  assert.throws(() => x.consume(5), RangeError);
  assert.equal(x.size, 4);
  assert.equal(x.consume().toString(), "abcd");
  return operations;
}
async function collect(api) {
  const ionic = rebind(
    path.join(tools, "@ionic/utils-subprocess/dist/index.js"),
    { "@ionic/utils-stream": api },
  );
  const cli = rebind(
    path.join(tools, "@capacitor/cli/dist/util/subprocess.js"),
    { "@ionic/utils-subprocess": ionic },
  );
  const out = [];
  // Launch this runtime with constant scripts only. No device commands.
  const version = ["-e", 'process.stdout.write("  8.2.0\\n")'];
  out.push(await cli.getCommandOutput(process.execPath, version));
  out.push(await cli.runCommand(process.execPath, version));
  const fail = [
    "-e",
    'process.stderr.write("fixture failed: α\\n");process.exitCode=2',
  ];
  out.push(await cli.getCommandOutput(process.execPath, fail));
  try {
    await cli.runCommand(process.execPath, fail);
    assert.fail("expected a failing fixture");
  } catch (error) {
    assert.equal(typeof error, "string");
    out.push(error);
  }
  const big = "α".repeat(65536);
  const large = await cli.runCommand(process.execPath, [
    "-e",
    'process.stdout.write("α".repeat(65536))',
  ]);
  assert.equal(large, big);
  // Control which channel delivers each chunk so scheduling cannot
  // reorder two separate OS pipes between the reference and the candidate.
  class RecordedProcess extends ionic.Subprocess {
    spawn() {
      const child = Object.assign(new EventEmitter(), {
        stdout: new PassThrough(),
        stderr: new PassThrough(),
      });
      setImmediate(() => {
        const utf = Buffer.from("iOS ✅");
        child.stdout.write(utf.subarray(0, 5));
        child.stdout.write(utf.subarray(5));
        child.stderr.write("\nwarning\n");
        child.stdout.write("done\n");
        child.stderr.end();
        child.stdout.end();
        setImmediate(() =>
          child.emit("close", this.name === "failure" ? 1 : 0, null),
        );
      });
      return child;
    }
  }
  out.push(await new RecordedProcess("success", []).output());
  out.push(await new RecordedProcess("success", []).combinedOutput());
  try {
    await new RecordedProcess("failure", []).output();
    assert.fail("expected a failed run");
  } catch (e) {
    assert.equal(e.exitCode, 1);
    out.push(e.output);
  }
  return out;
}
async function main() {
  const n = compareBytes();
  const expected = [
    "8.2.0",
    "  8.2.0\n",
    null,
    "fixture failed: α\n",
    "iOS ✅done\n",
    "iOS ✅\nwarning\ndone\n",
    "iOS ✅\nwarning\ndone\n",
  ];
  for (const api of [own, control])
    assert.deepEqual(await collect(api), expected);
  console.log(
    n,
    "byte queue operations, over-read rejection and 8 Ionic/Capacitor output cases passed",
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
