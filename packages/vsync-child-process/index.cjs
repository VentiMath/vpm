"use strict";
const { Worker } = require("node:worker_threads");
const { Writable } = require("node:stream");
const { SyncMessagePort } = require("vsync-message-port");

class SyncChildProcess {
  #worker;
  #events;
  #readBytes = 0;
  constructor(command, args, options) {
    if (!Array.isArray(args)) {
      options = args ?? options;
      args = [];
    }
    const { port1, port2 } = SyncMessagePort.createChannel();
    const channel = (this.#events = new SyncMessagePort(port1));
    try {
      this.#worker = new Worker(require.resolve("./worker.cjs"), {
        workerData: { command, args, options, port: port2 },
        transferList: [port2],
        execArgv: [],
      });
    } catch (e) {
      channel.close();
      port2.close();
      throw e;
    }
    this.stdin = new Writable({
      write(bytes, _, callback) {
        // Clone at write time. Never transfer a caller's shared buffer or slab.
        const input = new Uint8Array(bytes);
        channel.postMessage({ input }, [input.buffer]);
        callback();
      },
      final(callback) {
        channel.postMessage({ eof: true });
        callback();
      },
    });
  }
  next() {
    if (!this.#worker) return { done: true };
    const packet = this.#events.receiveMessage({ closedValue: null });
    if (!packet || packet.type === "exit") {
      this.#worker = undefined;
      this.#events.close();
      this.stdin.destroy();
      if (!packet)
        throw new Error("Child worker closed without reporting an exit");
      return { done: true, value: packet };
    }
    if (packet.type === "error") {
      const { message, ...details } = packet.error;
      throw Object.assign(new Error(message), details);
    }
    const data = packet.data;
    // A structured clone can keep both a backing slab and a nonzero offset.
    packet.data = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    this.#readBytes += data.byteLength;
    if (this.#readBytes >= 262144) {
      this.#events.postMessage({ consumed: this.#readBytes });
      this.#readBytes = 0;
    }
    return { done: false, value: packet };
  }
  kill(signal = "SIGTERM") {
    if (this.#worker) this.#events.postMessage({ signal });
  }
}
module.exports = { SyncChildProcess };
