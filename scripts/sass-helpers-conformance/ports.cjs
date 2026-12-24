"use strict";
const a = require("node:assert/strict");
const { entry, fixture } = require("./fixture.cjs");
const candidate = require(entry("vsync-message-port")),
  control = require("sync-message-port");
function replay(api) {
  const { port1, port2 } = api.SyncMessagePort.createChannel();
  const sides = [
    new api.SyncMessagePort(port1),
    new api.SyncMessagePort(port2),
  ];
  const results = [];
  try {
    for (let i = 0; i < 1024; i++) {
      const tx = sides[i % 2],
        rx = sides[1 - (i % 2)];
      const packet = {
        id: i,
        values: [
          null,
          undefined,
          i % 3 === 0,
          new Uint8Array([i & 255, i >> 8]),
        ],
      };
      tx.postMessage(packet);
      const msg =
        i % 3 === 0
          ? rx.receiveMessage({ timeout: 2000 })
          : rx.receiveMessageIfAvailable().message;
      a.deepEqual(msg, packet);
      results.push(msg);
    }
    sides[0].postMessage(0);
    sides[0].close();
    results.push(
      sides[1].receiveMessage({ timeout: 1000 }),
      sides[1].receiveMessage({ timeout: 1000, closedValue: "closed" }),
    );
    return results;
  } finally {
    for (const s of sides) s.close();
  }
}
function child(Child) {
  const script =
    "process.stdin.on('data',b=>process.stdout.write(b));process.stdin.on('end',()=>{process.stderr.write('done');process.exitCode=7})";
  const child = new Child(process.execPath, ["-e", script]);
  const start = Buffer.alloc(65536, 85),
    end = Buffer.from([0, 1, 255, 2]);
  child.stdin.write(start);
  child.stdin.end(end);
  const chunks = { stdout: [], stderr: [] };
  for (;;) {
    const result = child.next();
    if (result.done) {
      a.equal(result.value.code, 7);
      break;
    }
    chunks[result.value.type].push(result.value.data);
  }
  a.deepEqual(
    Buffer.concat(chunks.stdout),
    Buffer.concat([Buffer.alloc(65536, 85), Buffer.from([0, 1, 255, 2])]),
  );
  a.equal(Buffer.concat(chunks.stderr).toString(), "done");
  a.equal(child.next().done, true);
}
async function check() {
  a.deepEqual(replay(candidate), replay(control));
  const installed = fixture(__dirname, ["sync-message-port"]);
  try {
    child(installed.load("sync-child-process").SyncChildProcess);
    const own = installed.load("sass-embedded"),
      baseline = require("sass-embedded");
    const input = "$unit: 4px; .toolbar { button { padding: $unit * 2; } }";
    const expected = baseline.compileString(input).css;
    a.match(expected, /padding: 8px/);
    const sync = own.initCompiler();
    try {
      for (let i = 0; i < 132; i++) {
        const sheet = sync.compileString(
          input + " .item { order: " + i + "; }",
        );
        a.ok(sheet.css.startsWith(expected));
        a.ok(sheet.css.includes("order: " + i + ";"));
      }
      a.throws(() => sync.compileString(".invalid{ color: }"), /expression/i);
      a.equal(sync.compileString(input).css, expected);
    } finally {
      sync.dispose();
    }
    a.equal((await own.compileStringAsync(input)).css, expected);
    console.log(
      "1024 frames match upstream. Child binary echo, stderr and exit passed. Sass",
      installed.versions["sass-embedded"],
      "passed 132 sync replies, error recovery and async compile.",
    );
  } finally {
    installed.close();
  }
}
// An external timeout keeps worker boot failures bounded even for blocking reads.
if (process.argv[2] === "--check")
  check().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
else
  process.stdout.write(
    require("node:child_process").execFileSync(
      process.execPath,
      [__filename, "--check"],
      { encoding: "utf8", timeout: 45000, killSignal: "SIGKILL" },
    ),
  );
