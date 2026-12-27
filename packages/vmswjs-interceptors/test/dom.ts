import { getCleanUrl } from "vmswjs-interceptors";
import { FetchInterceptor } from "vmswjs-interceptors/fetch";
const adapter = new FetchInterceptor();
adapter.on("request", ({ request, controller }) => {
  if (getCleanUrl(new URL(request.url), false) === "/example")
    controller.respondWith(Response.json({ ok: true }));
});
adapter.on("response", ({ response, isMockedResponse }) => {
  if (isMockedResponse) void response.text();
});
// @ts-expect-error no XHR surface
adapter.on("xhr", () => {});
adapter.apply();
adapter.dispose();
