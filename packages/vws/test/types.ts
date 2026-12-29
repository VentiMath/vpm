import Client = require("vws");
const ws = new Client("wss://example.com", "one", { maxPayload: 8192 });
ws.on("message", (bytes, binary) => binary && bytes.byteLength);
ws.on("upgrade", (r) => r.headers["set-cookie"]);
ws.once("open", () => ws.send("ok", { binary: false }, (err) => err?.message));
// @ts-expect-error Masking is mandatory
ws.send("x", { mask: false });
// @ts-expect-error Close status must be a number
ws.close("done");
