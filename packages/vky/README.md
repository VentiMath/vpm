# vky

An independently written HTTP client built on native `fetch`. The root entry
targets Ky 2.2.0. The `vky/legacy` entry preserves the
existing application's Ky 1.8.1 calling conventions during migration. Both use
one request pipeline, with no runtime dependencies or copied Ky runtime.

```js
import ky, {isHTTPError} from 'vky';

const api = ky.create({baseUrl: 'https://example.test/api/'});
const problems = await api.get('problems', {searchParams: {paper: 'sample'}}).json();
try {
  await api.post('signups', {json: {name: 'Ada'}});
} catch (error) {
  if (isHTTPError(error)) console.log(error.response.status, error.data);
}
```

The root entry uses `prefix`/`baseUrl`, state-object hook arguments and populated
`HTTPError.data`. As in Ky 2, reading error data consumes the response body.
The legacy entry uses `prefixUrl`, positional request/response hooks and leaves
`HTTPError.response` readable. It also keeps the older empty-JSON result (`''`);
the root rejects empty JSON. Error classes have shared identity across entries.

```js
import ky, {HTTPError} from 'vky/legacy';

const api = ky.create({
  prefixUrl: 'https://example.test/api',
  hooks: {beforeRequest: [(request) => request.headers.set('X-Client', 'example')]},
});
try {
  await api.get('scoresheets/sign').json();
} catch (error) {
  if (error instanceof HTTPError) console.log(await error.response.json());
}
```

## Verified scope

String, URL and Request inputs; GET/POST/PUT/PATCH/DELETE/HEAD and current QUERY;
headers, search parameters, native Fetch options, JSON/form/binary/stream bodies;
`create`/`extend`; JSON/text/bytes/ArrayBuffer/Blob/FormData shortcuts; custom fetch
and JSON conversion; init, before-request, before-retry, after-response and
before-error hooks; conditional HTTP errors; retry policy, delay, server backoff,
jitter and timeout retry; caller cancellation, per-attempt/body timeouts, a total
deadline and actual-byte response-size limits. Native Fetch owns networking,
credentials, redirect policy and browser CORS enforcement.

Modern query layers append values, while `undefined` removes that parameter.
Legacy query options replace the input query. Modern before-request hooks run
once; legacy hooks run before each attempt. A modern returned Request continues
the hook chain; the legacy entry stops it, preserving mock-worker preparation.
Before-retry hooks may return a Request, Response, `ky.stop`, or replacement
`timeout`, `fetch` and `throwHttpErrors` options. Other replacement keys reject.

## VentiMath integration

Import the client, `HTTPError` and their types from `vky/legacy` together.
Point test mocks and dynamic imports at the same entry. The app uses
`prefixUrl`, positional request hooks and a readable error body. The root API
would require changing all three.

```ts
import ky, { HTTPError, type NormalizedOptions } from 'vky/legacy';

const api = ky.create({
  prefixUrl: '/api',
  hooks: {
    beforeRequest: [(request, options: NormalizedOptions) => {
      request.headers.set('x-client-method', options.method);
    }],
  },
});

async function save(name: string) {
  try {
    const response = await api.post('signup', { json: { name } });
    return await response.json<{ id: string }>();
  } catch (error) {
    if (error instanceof HTTPError && error.response.status === 400)
      return error.response.json<{ fields: Record<string, string> }>();
    throw error;
  }
}
```

The type argument describes the expected body. It does not validate the JSON.
The same typing works on shortcut and awaited responses. The
[site trial](../../scripts/ky-conformance/README.md#site-trial) tested the
packed client without changing the app's request or error-handling logic.

## Boundaries and differences

This is not a claim of complete Ky API parity. Upload/download progress,
Standard Schema JSON validation, `ky.retry`/ForceRetryError and all possible
third-party extensions are outside the verified scope. Progress options and
schema arguments reject; unavailable exports are not advertised. Error message
wording and undocumented normalized-option details can differ. Browser checks
currently cover Chrome, not Safari/Firefox.

Configuration such as retry counts, timer durations, hooks and size limits is
validated before transport. Cancellation is checked before hooks and races
custom transports that ignore their signal. Shortcut body reads cancel their
reader on timeout/abort; body failures never replay a completed mutation. Finite
size limits count actual streamed bytes, independent of `Content-Length`.
For JSON mutations the client serializes once and reuses the string on retries.
A hook can replace a request or remove its content type. Consuming the original
body in a hook still prevents dispatch.

Node 24, Bun and browsers providing native Fetch, Web Streams and
`AbortSignal.any` are supported targets. There is no React dependency.

## Evidence

[Provenance](PROVENANCE.json) and [conformance checks](../../scripts/ky-conformance/README.md)
describe the covered APIs. The two benchmark suites use different controls.

- [VentiMath calls](bench/application/README.md) compare `vky/legacy` with
  Ky 1.8.1 for a query with hooks, a JSON signup and a validation error.
- [Root API](bench/results/README.md) compares `vky` with Ky 2.2.0. The
  zero-delay retry case avoids a timer turn and cannot predict network backoff.

In the application benchmark, neither runtime showed a consistent GET
difference beyond the controls. JSON POST took about 11.0 µs on Bun versus
5.6 µs for Ky 1.8.1. Reading validation errors took about 10% longer on
Node and 44% longer on Bun. The Node POST difference was inconclusive.

Both suites measure client work with synthetic Fetch responses on Node 24 and Bun
1.5.0. They exclude network and server latency. The
[historical comparison](bench/previous/README.md) measures an earlier
cancellation change on the same runtime on each side.
