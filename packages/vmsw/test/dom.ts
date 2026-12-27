import { http, HttpResponse, type HttpHandler } from "vmsw";
import { setupWorker } from "vmsw/browser";
const routes: HttpHandler[] = [
  http.get("/api/mock/list", async ({ request }) =>
    HttpResponse.json(Object.fromEntries(new URL(request.url).searchParams)),
  ),
  http.post("/api/mock/list", async ({ request }) =>
    HttpResponse.json(await request.json(), { status: 201 }),
  ),
  http.put("/api/mock/list/:id", async ({ params, request }) =>
    HttpResponse.json({ id: params.id, data: await request.json() }),
  ),
  http.delete("/api/mock/list/:id", ({ params }) =>
    HttpResponse.json({ deleted: params.id }),
  ),
];
const worker = setupWorker(...routes);
void worker.start({
  quiet: true,
  onUnhandledRequest: "bypass",
  serviceWorker: { url: "/mockServiceWorker.js" },
});
worker.stop();
// @ts-expect-error only HTTP methods used by the mock adapter
http.options("/api/mock/list", () => HttpResponse.json(null));
