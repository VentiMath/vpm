"use strict";
const {
  isMainThread,
  MessageChannel,
  Worker,
  workerData,
} = require("node:worker_threads");
const { SyncMessagePort: P, TimeoutException } = require("vsync-message-port");

if (!isMainThread && workerData?.mode) {
  const r = new P(workerData.end);
  if (workerData.mode === "echo") {
    r.on("message", (frame) => {
      r.postMessage(frame, [frame.data.buffer]);
      if (frame.id === 99) r.close();
    });
  } else if (workerData.mode === "delayed") {
    setTimeout(() => {
      r.postMessage("first");
      r.postMessage("last");
      r.close();
    }, 25);
  } else setTimeout(() => r.close(), 25);
} else {
  const a = require("node:assert/strict"),
    test = require("node:test");
  function pair() {
    const { port1, port2 } = P.createChannel();
    return [new P(port1), new P(port2)];
  }
  function remote(mode) {
    const { port1, port2 } = P.createChannel();
    const port = new P(port1);
    const worker = new Worker(__filename, {
      workerData: { mode, end: port2 },
      transferList: [port2],
    });
    return { worker, port };
  }
  test("requires paired channel endpoints and shares module exports", async () => {
    const mod = await import("vsync-message-port");
    a.equal(mod.SyncMessagePort, P);
    a.equal(mod.TimeoutException, TimeoutException);
    const { port1, port2 } = new MessageChannel();
    try {
      a.throws(() => new P(port1), /createChannel/);
    } finally {
      port1.close();
      port2.close();
    }
  });
  test("nonblocking reads distinguish empty from undefined and drain before closure", () => {
    const [x, y] = pair();
    try {
      a.equal(y.receiveMessageIfAvailable(), undefined);
      const frames = [
        undefined,
        false,
        null,
        0,
        "",
        { id: 18, bytes: new Uint8Array([4, 8, 15]) },
      ];
      for (const frame of frames) x.postMessage(frame);
      x.close();
      for (const frame of frames)
        a.deepEqual(y.receiveMessageIfAvailable(), { message: frame });
      a.equal(
        y.receiveMessage({ timeout: 50, closedValue: undefined }),
        undefined,
      );
      a.throws(() => y.receiveMessage({ timeout: 50 }), /closed/);
      a.equal(y.receiveMessageIfAvailable(), undefined);
    } finally {
      x.close();
      y.close();
    }
  });
  test("timeouts are independent, including explicit undefined and zero", () => {
    const [x, y] = pair();
    try {
      a.throws(() => x.receiveMessage({ timeout: 1 }), TimeoutException);
      for (const value of [false, undefined, 0, "none"])
        a.equal(y.receiveMessage({ timeout: 0, timeoutValue: value }), value);
      x.postMessage("ready");
      a.equal(y.receiveMessage({ timeout: 0 }), "ready");
    } finally {
      x.close();
      y.close();
    }
  });
  test("failed clones leave the next receive intact", () => {
    const [x, y] = pair();
    try {
      a.throws(() => x.postMessage(() => {}));
      a.equal(y.receiveMessageIfAvailable(), undefined);
      x.postMessage(7);
      a.equal(y.receiveMessage({ timeout: 500 }), 7);
    } finally {
      x.close();
      y.close();
    }
  });
  test("a blocking reader takes precedence over an asynchronous listener", async () => {
    const [x, y] = pair();
    try {
      const pending = new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error("message timeout")), 3000);
        y.once("message", (value) => {
          clearTimeout(timer);
          resolve(value);
        });
      });
      x.postMessage("immediate");
      a.equal(y.receiveMessage({ timeout: 500 }), "immediate");
      x.postMessage("next");
      a.equal(await pending, "next");
      x.postMessage("remaining");
      await new Promise((r) => setTimeout(r, 10));
      a.equal(y.receiveMessage({ timeout: 500 }), "remaining");
    } finally {
      x.close();
      y.close();
    }
  });
  test("a transferred endpoint wakes a sleeping reader, then closes after both messages", async () => {
    const { worker, port } = remote("delayed");
    try {
      const options = { timeout: 5000, closedValue: "end" };
      a.deepEqual(
        [
          port.receiveMessage(options),
          port.receiveMessage(options),
          port.receiveMessage(options),
        ],
        ["first", "last", "end"],
      );
    } finally {
      port.close();
      await worker.terminate();
    }
  });
  test("peer closure wakes a waiting reader without a payload", async () => {
    const { worker, port } = remote("close");
    try {
      a.equal(
        port.receiveMessage({ timeout: 5000, closedValue: false }),
        false,
      );
    } finally {
      port.close();
      await worker.terminate();
    }
  });
  test("concurrent worker traffic preserves order and binary transfer ownership", async () => {
    const { worker, port } = remote("echo");
    try {
      for (let id = 0; id < 100; id++) {
        const data = new Uint8Array(1024).fill(id);
        port.postMessage({ id, data }, [data.buffer]);
        a.equal(data.byteLength, 0);
      }
      for (let id = 0; id < 100; id++) {
        const frame = port.receiveMessage({ timeout: 5000 });
        a.equal(frame.id, id);
        a.deepEqual(frame.data, new Uint8Array(1024).fill(id));
      }
      a.equal(
        port.receiveMessage({ timeout: 5000, closedValue: "eof" }),
        "eof",
      );
    } finally {
      port.close();
      await worker.terminate();
    }
  });
}
