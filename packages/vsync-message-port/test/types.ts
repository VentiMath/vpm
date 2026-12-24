import ports = require("vsync-message-port");
const { port1, port2 } = ports.SyncMessagePort.createChannel();
const a = new ports.SyncMessagePort(port1);
const b = new ports.SyncMessagePort(port2);
a.postMessage({ event: "stdout", data: new Uint8Array() });
const received: unknown = b.receiveMessage({
  timeout: 100,
  closedValue: undefined,
});
a.once("message", (x) => b.postMessage(x));
a.on("close", () => b.close());
// @ts-expect-error expects milliseconds
a.receiveMessage({ timeout: "10" });
