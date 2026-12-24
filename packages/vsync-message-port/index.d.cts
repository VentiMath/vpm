export interface ReceiveMessageOptions {
  timeout?: number;
  timeoutValue?: unknown;
  closedValue?: unknown;
}
export class TimeoutException extends Error {}
// Pick up the host's native endpoint type when supplied by Node or DOM types.
interface Endpoint {
  close(): void;
  postMessage(value: unknown): void;
}
type Channel = typeof globalThis extends {
  MessageChannel: new () => infer T extends {
    port1: Endpoint;
    port2: Endpoint;
  };
}
  ? T
  : { port1: Endpoint; port2: Endpoint };
type Listener = (message: unknown) => void;
export class SyncMessagePort {
  static createChannel(): Channel;
  constructor(port: Endpoint);
  postMessage(value: unknown, transferList?: readonly object[]): void;
  receiveMessageIfAvailable(): { message: unknown } | undefined;
  receiveMessage(options?: ReceiveMessageOptions): unknown;
  close(): void;
  on(event: "message" | "messageerror", listener: Listener): this;
  on(event: "close", listener: () => void): this;
  once(event: "message" | "messageerror", listener: Listener): this;
  once(event: "close", listener: () => void): this;
  off(event: "message" | "messageerror" | "close", listener: Listener): this;
  removeListener(
    event: "message" | "messageerror" | "close",
    listener: Listener,
  ): this;
}
