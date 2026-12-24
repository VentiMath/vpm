"use strict";
const { workerData } = require("node:worker_threads");
const { spawn } = require("node:child_process");
const { SyncMessagePort } = require("vsync-message-port");
const { command, args, options, port } = workerData;
const events = new SyncMessagePort(port);
let finished = false;
function report(error) {
  if (!finished)
    events.postMessage({
      type: "error",
      error: { ...error, message: error.message, name: error.name },
    });
}
function finish(code, signal) {
  if (finished) return;
  finished = true;
  events.postMessage(
    signal ? { type: "exit", signal } : { type: "exit", code: code ?? 1 },
  );
  events.close();
}

function run() {
  const child = spawn(command, args, { ...options, stdio: "pipe" });
  child.on("error", (error) => {
    report(error);
    if (!child.pid) finish(1);
  });
  // 'exit' may arrive before the last bytes from either pipe.
  child.once("close", finish);
  events.once("close", () => {
    if (!finished) child.kill();
  });
  child.stdin.on("error", report);
  let pending = 0;
  const limit = 1024 * 1024;
  for (const type of ["stdout", "stderr"]) {
    child[type].on("error", report);
    child[type].on("data", (data) => {
      // Transfer only this chunk. The stream can reuse its backing store.
      const frame = new Uint8Array(data);
      pending += frame.byteLength;
      events.postMessage({ type, data: frame }, [frame.buffer]);
      if (pending >= limit) {
        child.stdout.pause();
        child.stderr.pause();
      }
    });
  }
  events.on("message", (msg) => {
    try {
      if (msg.input) child.stdin.write(msg.input);
      else if (msg.eof) child.stdin.end();
      else if (msg.consumed) {
        const wasPaused = pending >= limit;
        pending -= msg.consumed;
        if (wasPaused && pending < limit) {
          child.stdout.resume();
          child.stderr.resume();
        }
      } else child.kill(msg.signal);
    } catch (error) {
      report(error);
    }
  });
}
try {
  run();
} catch (e) {
  report(e);
  finish(1);
}
