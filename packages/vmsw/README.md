# vmsw

Development mocks for the browser. Targets the `msw` 2.7.5 call sites that
register HTTP handlers, send JSON and start a worker on the first mock API
request. Built on `vmswjs-interceptors`, `vstatuses` and browser primitives.

```js
import { http, HttpResponse } from "vmsw";
import { setupWorker } from "vmsw/browser";

const worker = setupWorker(
  http.get("/api/mock/rows/:id", ({ params }) =>
    HttpResponse.json({ id: params.id })),
);
await worker.start({
  quiet: true,
  onUnhandledRequest: "bypass",
  serviceWorker: { url: "/mockServiceWorker.js" },
});
```

Start only in development and await startup before requesting a mock URL.
The page can use an existing MSW 2.7.5 worker. To replace it, serve
`vmsw/mockServiceWorker.js` at the same URL as JavaScript on the development
origin. No postinstall step writes to the consumer. When service workers are
unavailable, startup installs a Fetch fallback. An explicit registration
failure rejects startup and permits a retry. Call `worker.stop()` to end the
page's session. The registration can serve other tabs.

The page responds only to same-origin `/api/mock/` requests. GET, POST, PUT
and DELETE support literal paths and named segments. Queries remain available
to resolvers. Matching handlers run in registration order. Unmatched requests
go to the network. A throwing resolver returns a generic 500 response. The
worker uses a 30-second deadline for the page to reply.

This targets the application's development adapter. It excludes GraphQL,
WebSockets, Node servers, XHR fallback, cookie simulation, generators, CLI
installation, wildcard routes and the wider MSW 3.x surface.

[Verification](../../scripts/msw-conformance#worker-lifecycle) covers both
worker scripts and the fallback. [Measurements](bench/results) time synthetic
handlers and responses without browser startup, worker messaging or network I/O.
