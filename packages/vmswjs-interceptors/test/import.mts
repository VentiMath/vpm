import { getCleanUrl } from "vmswjs-interceptors";
import { FetchInterceptor, type RequestEvent } from "vmswjs-interceptors/fetch";
const url: string = getCleanUrl(new URL("https://example.test/foo?q=test"));
const adapter = new FetchInterceptor();
adapter.on("request", ({ controller, request }: RequestEvent) => {
  if (request.url === url) controller.errorWith(new TypeError("Unavailable"));
});
adapter.removeAllListeners("request");
