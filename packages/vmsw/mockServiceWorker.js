"use strict";
// Development only. An activation belongs to the requesting window, never
// the entire origin. Non-mock traffic goes directly through the browser.
const enabled = new Set();
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("message", (event) => {
  const client = event.source;
  if (!client || client.type !== "window") return;
  switch (event.data) {
    case "MOCK_ACTIVATE":
      enabled.add(client.id);
      client.postMessage({
        type: "MOCKING_ENABLED",
        payload: { client: { id: client.id, frameType: client.frameType } },
      });
      break;
    case "KEEPALIVE_REQUEST":
      client.postMessage({ type: "KEEPALIVE_RESPONSE" });
      break;
    case "MOCK_DEACTIVATE":
    case "CLIENT_CLOSED":
      enabled.delete(client.id);
      break;
  }
});
async function handle(request, id) {
  const client = await self.clients.get(id);
  if (!client) {
    enabled.delete(id);
    return fetch(request);
  }
  const body = request.body ? await request.clone().arrayBuffer() : null;
  const payload = {
    id: crypto.randomUUID(),
    method: request.method,
    url: request.url,
    credentials: request.credentials,
    headers: Array.from(request.headers),
    body,
  };
  const { port1, port2 } = new MessageChannel();
  let timeout;
  try {
    const reply = await new Promise((resolve, reject) => {
      timeout = setTimeout(
        () => reject(new Error("Mock resolver timed out")),
        30000,
      );
      port1.onmessage = (event) => resolve(event.data);
      port1.onmessageerror = () => reject(new Error("Invalid mock response"));
      client.postMessage(
        { type: "REQUEST", payload },
        body ? [port2, body] : [port2],
      );
    });
    if (reply.type === "PASSTHROUGH") return fetch(request);
    if (reply.type !== "MOCK_RESPONSE" || reply.data.status === 0)
      return Response.error();
    return new Response(reply.data.body, reply.data);
  } finally {
    clearTimeout(timeout);
    port1.close();
  }
}
self.addEventListener("fetch", (event) => {
  if (!enabled.has(event.clientId) || event.request.mode === "navigate") return;
  const url = new URL(event.request.url);
  if (
    url.origin !== self.location.origin ||
    !url.pathname.startsWith("/api/mock/")
  )
    return;
  event.respondWith(handle(event.request, event.clientId));
});
