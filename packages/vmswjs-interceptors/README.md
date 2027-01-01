# vmswjs-interceptors

Browser request matching and the Fetch fallback for development mocks.
Targets the parts of `@mswjs/interceptors` 0.37.6 used by the MSW 2.7.5 path.
No runtime dependencies.

```js
import { getCleanUrl } from "vmswjs-interceptors";
import { FetchInterceptor } from "vmswjs-interceptors/fetch";

const adapter = new FetchInterceptor();
adapter.on("request", ({ request, controller }) => {
  if (getCleanUrl(new URL(request.url)) === location.origin + "/api/mock/list") {
    controller.respondWith(Response.json([]));
  }
});
adapter.apply();
// Call adapter.dispose() when leaving the fixture.
```

The matching key excludes query and fragment. Encoded slashes stay in their
segment. A listener may decline after reading the body. The native request
still has its payload. An abort cancels the caller's wait. The last active
adapter restores Fetch only if it still owns the wrapper. After disposal,
reusing the same adapter starts a fresh set of listeners. A request from the
old session cannot reach the new request or response listeners.

Only the URL helper and the Fetch entry point are included. This scope
excludes XHR, WebSockets, Node socket transports, redirects from mock
responses, batch interceptors and the complete 0.45.x API. Use the Fetch
adapter for development fixtures in one browser realm.

[Caller comparisons](../../scripts/msw-conformance#request-matching) and
[paired measurements](bench/results) cover route keys and synthetic requests.
