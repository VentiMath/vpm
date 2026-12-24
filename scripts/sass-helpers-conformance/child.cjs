"use strict";
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const { fixture } = require("./fixture.cjs");

function inputOwnership(Child) {
  const task = new Child(process.execPath, [
    "-e",
    "process.stdin.pipe(process.stdout)",
  ]);
  const input = Buffer.alloc(128, 113);
  task.stdin.write(input);
  const remaining = input.byteLength;
  task.stdin.end();
  const chunks = [];
  for (;;) {
    const event = task.next();
    if (event.done) break;
    chunks.push(event.value.data);
  }
  assert.deepEqual(Buffer.concat(chunks), Buffer.alloc(128, 113));
  return remaining;
}
function replay(compiler) {
  const output = [];
  try {
    for (let id = 0; id < 144; id++) {
      const label = id === 70 ? "λ".repeat(105000) : "done";
      const source =
        ".tool { $unit: 3px; &-item { margin: $unit * " +
        id +
        '; content:"' +
        label +
        '" } }';
      output.push(compiler.compileString(source).css);
      if (id === 55)
        assert.throws(() => compiler.compileString(".x{left:}"), /expression/i);
    }
    assert.match(output[143], /429px/);
    assert.ok(output[70].length > 105000);
    return output;
  } finally {
    compiler.dispose();
  }
}
if (process.argv[2] === "--replay") {
  const setup = fixture(__dirname, ["sync-child-process"]);
  try {
    assert.equal(
      inputOwnership(require("sync-child-process").SyncChildProcess),
      0,
    );
    assert.equal(
      inputOwnership(setup.load("sync-child-process").SyncChildProcess),
      128,
    );
    const baseline = require("sass-embedded"),
      current = setup.load("sass-embedded");
    const expected = replay(baseline.initCompiler());
    assert.deepEqual(replay(current.initCompiler()), expected);
    assert.equal(
      current.compileString("p{ color: red }").css,
      baseline.compileString("p{ color: red }").css,
    );
    console.log(
      "Sass",
      setup.versions["sass-embedded"],
      "matched 144 requests, error recovery, large UTF-8 reply and fresh start.",
    );
  } finally {
    setup.close();
  }
} else {
  process.stdout.write(
    execFileSync(process.execPath, [__filename, "--replay"], {
      timeout: 45000,
      killSignal: "SIGKILL",
    }),
  );
}
