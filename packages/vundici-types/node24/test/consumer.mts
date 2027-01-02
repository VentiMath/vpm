import { createServer, CloseEvent as HttpClose, WebSocket as HttpSocket } from "node:http";
import { BroadcastChannel } from "node:worker_threads";

const controller = new AbortController();
const form = new FormData();
form.set("caption", "test");
form.append("file", new Blob(["input"]), "upload.txt");
const header = new Headers([["X-Test", "one"]]);
header.append("X-Test", "two");
const input = new Request(new URL("https://example.invalid"), {
  body: form,
  method: "POST",
  headers: header,
  signal: controller.signal,
  redirect: "manual",
});
async function load() {
  const response = await fetch(input.clone());
  const status: number = response.status;
  const received: string | null = response.headers.get("content-type");
  const bytes: Uint8Array = await response.clone().bytes();
  const body: unknown = await response.json();
  const next: Response = Response.json({ status, received, body }, { headers: header });
  return [new Response(Uint8Array.from(bytes)), next, Response.redirect(input.url, 302)];
}
const server = createServer((_req, reply) => reply.end("ok"));
const sock = new HttpSocket("wss://example.invalid");
sock.send("connected");
sock.close(1000);
const reason: string = new HttpClose("close", { code: 1000 }).reason;
const port1 = new BroadcastChannel("events");
port1.onmessage = (event) => {
  const value: unknown = event.data;
};
const feed = new EventSource("https://example.invalid/events");
feed.close();
void [server, load, reason];

// Dropping the web library while skipping declaration checks can silently
// erase these errors. Require each assertion to catch lost types.
// @ts-expect-error the response code is numeric
const wrong: string = (await fetch(input)).status;
// @ts-expect-error a header value is text
header.set("n", 3);
// @ts-expect-error only named redirect policies are allowed
new Request(input, { redirect: "always" });
// @ts-expect-error a signal must be an AbortSignal
fetch(input, { signal: true });
// @ts-expect-error status is numeric
Response.json({}, { status: "200" });
// @ts-expect-error a close code must be numeric
sock.close("1000");
