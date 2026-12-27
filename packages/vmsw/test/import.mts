import { http, HttpResponse, matchRequestUrl } from "vmsw";
import { setupWorker, type SetupWorker } from "vmsw/browser";
const worker: SetupWorker = setupWorker(
  http.get("/api/mock/test/:id", ({ params }) =>
    HttpResponse.json({ id: params.id }),
  ),
);
const running: Promise<ServiceWorkerRegistration | undefined> = worker.start({
  onUnhandledRequest: "bypass",
  quiet: true,
});
const result = matchRequestUrl(new URL("https://example.test/"), "/");
void [running, result];
// @ts-expect-error no Node server handler
worker.listen();
