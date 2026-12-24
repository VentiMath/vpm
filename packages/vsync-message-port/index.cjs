"use strict";
const { EventEmitter } = require("node:events");
const { MessageChannel, receiveMessageOnPort } = require("node:worker_threads");
const CLOSED = 2;
class TimeoutException extends Error {}

// Payloads remain on the native MessagePort. Each direction has a change
// signal, not a queue length: receiving or observing a message needs no ack.
function wake(cells, index) {
  Atomics.add(cells, index, 1);
  Atomics.notify(cells, index, 1);
}
function end(cells) {
  if (Atomics.exchange(cells, CLOSED, 1) === 0) {
    wake(cells, 0);
    wake(cells, 1);
  }
}
class SyncMessagePort extends EventEmitter {
  #port;
  #signals;
  #side;
  #ended = false;
  #inbox = [];
  #cursor = 0;
  static createChannel() {
    const pair = new MessageChannel();
    // The first packet travels with each endpoint, including through a transfer.
    const signals = new Int32Array(
      new SharedArrayBuffer(3 * Int32Array.BYTES_PER_ELEMENT),
    );
    pair.port1.postMessage({ vpmSignal: signals, side: 1 });
    pair.port2.postMessage({ vpmSignal: signals, side: 0 });
    return pair;
  }
  constructor(port) {
    super();
    const header = receiveMessageOnPort(port)?.message;
    const signals = header?.vpmSignal;
    if (
      !(signals instanceof Int32Array) ||
      signals.length !== 3 ||
      !(signals.buffer instanceof SharedArrayBuffer) ||
      (header.side !== 0 && header.side !== 1)
    ) {
      throw new TypeError(
        "Expected a port from SyncMessagePort.createChannel()",
      );
    }
    this.#side = header.side;
    this.#signals = signals;
    this.#port = port;
    port.on("messageerror", (error) => this.emit("messageerror", error));
    port.once("close", () => {
      end(signals);
      this.#ended = true;
      this.emit("close");
    });
    // Leave data on the native queue until the caller opts into events.
    // If a once-listener disappears, retain any further delivered packets.
    const start = (event) => {
      if (event !== "message") return;
      this.removeListener("newListener", start);
      port.on("message", (value) => {
        if (!this.emit("message", value)) this.#inbox.push({ message: value });
      });
    };
    this.on("newListener", start);
  }
  postMessage(value, transferList) {
    if (this.#ended || Atomics.load(this.#signals, CLOSED)) return;
    this.#port.postMessage(value, transferList);
    wake(this.#signals, 1 - this.#side);
  }
  receiveMessageIfAvailable() {
    if (this.#inbox.length) {
      const item = this.#inbox[this.#cursor];
      this.#inbox[this.#cursor++] = undefined;
      if (this.#cursor === this.#inbox.length) {
        this.#cursor = 0;
        this.#inbox.length = 0;
      }
      return item;
    }
    return receiveMessageOnPort(this.#port);
  }
  receiveMessage(options) {
    const timeout = options?.timeout;
    const deadline =
      timeout === undefined
        ? Infinity
        : performance.now() + Math.max(0, Number(timeout));
    const signals = this.#signals,
      slot = this.#side;
    for (;;) {
      // Read the generation before probing. A concurrent post between the
      // empty probe and wait makes Atomics.wait return "not-equal".
      const observed = Atomics.load(signals, slot);
      const stopped = Atomics.load(signals, CLOSED);
      const packet = this.receiveMessageIfAvailable();
      if (packet) return packet.message;
      if (stopped) {
        if (options && Object.hasOwn(options, "closedValue"))
          return options.closedValue;
        throw new Error("The SyncMessagePort's channel is closed.");
      }
      const left =
        deadline === Infinity ? Infinity : deadline - performance.now();
      if (!(left > 0)) {
        if (options && Object.hasOwn(options, "timeoutValue"))
          return options.timeoutValue;
        throw new TimeoutException(
          "SyncMessagePort.receiveMessage() timed out.",
        );
      }
      Atomics.wait(signals, slot, observed, left);
    }
  }
  close() {
    if (this.#ended) return;
    this.#ended = true;
    end(this.#signals);
    this.#port.close();
  }
}
module.exports = { SyncMessagePort, TimeoutException };
