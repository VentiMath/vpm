"use strict";
// Mount this handler only at /vfirebase-auth/callback. No scripts, cookies,
// storage or outbound connections are needed on the callback document.
async function handleAuthCallback(request) {
  const headers = {
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy":
      "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  };
  const fail = (status) => new Response(null, { status, headers });
  if (new URL(request.url).pathname !== "/vfirebase-auth/callback")
    return fail(404);
  if (!["GET", "POST"].includes(request.method)) return fail(405);
  let contents = "";
  if (request.method === "POST") {
    if (
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() !== "application/x-www-form-urlencoded"
    )
      return fail(415);
    const reader = request.body?.getReader();
    if (!reader) return fail(400);
    const decoder = new TextDecoder();
    let size = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 65536) {
        await reader.cancel();
        return fail(413);
      }
      contents += decoder.decode(value, { stream: true });
    }
    contents += decoder.decode();
  }
  const text = contents
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return new Response(
    `<!doctype html><meta charset="utf-8"><title>Sign-in</title><div hidden id="vfirebase-auth-response">${text}</div>`,
    { headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } },
  );
}
module.exports = { handleAuthCallback };
