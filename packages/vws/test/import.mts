import WebSocket, { WebSocket as Client } from "vws";
const client: Client = new WebSocket("ws://localhost");
client.on("close", (code, reason) => reason.byteLength);
client.send(new Uint8Array(1));
// @ts-expect-error A message is not an arbitrary object
client.send({ ok: true });
