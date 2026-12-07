# vfinalhandler

Final HTTP error and 404 responses for Node.js 24+ and Bun. An independent implementation of
`finalhandler` **2.1.1** with guarded completion, consistent response framing, and
bundled TypeScript declarations.

All six direct dependencies are VPM packages: [`vdebug`](../vdebug),
[`vencodeurl`](../vencodeurl), [`vescape-html`](../vescape-html),
[`von-finished`](../von-finished), [`vparseurl`](../vparseurl), and
[`vstatuses`](../vstatuses). Through those packages it also uses `vms` and
`vee-first`. This complete dependency closure is now independently implemented. It remains
unreleased; application adoption is separate.

## Use

```js
const http = require('node:http');
const finalhandler = require('vfinalhandler');

http.createServer((req, res) => {
  const done = finalhandler(req, res, {
    env: 'production',
    onerror(error) { console.error(error); },
  });

  // Pass done to your router, or call it when no route handled the request.
  // Call done(error) for an unhandled error.
  done();
}).listen(3000);
```

ES modules can use `import finalhandler from 'vfinalhandler'`.

## API and compatible behavior

`finalhandler(request, response, options?)` returns `done(error?)`. Calling it
without a truthy error produces a 404 HTML page naming the method and original
pathname, omitting the query. URLs are encoded and HTML text is escaped.

For errors, status selection is `error.status`, then `error.statusCode`, then
`response.statusCode`, then 500. Each candidate must be an integer from 400 to
599. `error.headers` is used only when the error supplies a valid status. Other
response headers remain unless they describe the replaced body or its framing.

`options.env` defaults to `NODE_ENV`, then `development`. Production pages contain
only the status phrase, even if an error has `expose: true`. Other environments
use `error.stack`, then `error.toString()`, then the status phrase. Newlines and
repeated spaces retain upstream HTML formatting. HEAD sends the same content
length as GET without a body; HTTP/2 does not assign a reason phrase.

`options.onerror(error, request, response)` runs through `setImmediate` for the
first accepted error, including when the response can no longer be changed.
The callback is not awaited. Invalid non-null callback values fail at handler
construction. The `DEBUG=finalhandler` logging namespace is retained.

Unread request bodies are unpiped and drained with `von-finished` before writing.
This preserves connection reuse. Application/server request timeouts still govern
clients that do not finish sending their bodies.

## Improvements and intentional differences

- **One completion:** the first accepted call wins, preventing duplicate writes.
  A 404 ignored because headers have already been sent does not consume the
  handler; a later error can still close that partial response. Errors passed
  after an accepted call are not written, but they are still reported through
  `onerror`, since frameworks such as Express log errors only through it.
- **Recheck after draining:** if another writer sends headers while the body is
  draining, a pending error closes the partial response and a pending 404 is
  ignored. Completed/destroyed responses and aborted requests receive no new
  writes. Errors arriving after a completed response do not destroy its otherwise
  reusable connection.
- **Consistent framing:** removes `Transfer-Encoding` and `Trailer` before setting
  `Content-Length`. Upstream can send both transfer encoding and content length,
  which Node and Bun HTTP clients reject. Error headers cannot reintroduce those
  fields or obsolete `Content-Encoding` and `Content-Language`. A previous
  Content-Range is removed, but an explicit 416 error's Content-Range is
  preserved: send/serve-static use it to report the full representation length.
  Content type/length, CSP, and `nosniff` are controlled by the generated page.
- **Valid numeric statuses:** rejects NaN and fractional codes. Unknown integer
  4xx/5xx codes remain usable, with `Unknown Error` as their phrase instead of an
  undefined message.
- **Stable header snapshot:** the error header object is read once and
  array values such as `Set-Cookie` are copied before
  draining, so later mutation does not change the pending response.
- **Readable missing paths:** absent, invalid, or empty pathnames use `resource`.
  The existing VPM URL and HTML fixes apply to the generated pages.

These changes do not establish a security vulnerability in upstream or an
application-wide performance improvement. Node still validates custom headers;
invalid header values and exceptions from application getters/callbacks are not
silenced. The library retains legacy URL parsing semantics through `vparseurl`.

## Verification

[31 local tests](test/handler.test.cjs) include 480 ordinary-response comparisons,
all standard error statuses, lifecycle races, header getters/snapshots and [real
HTTP/1 and HTTP/2 requests](test/http.test.cjs). The original finalhandler 2.1.1
suite passes **106 cases** on Node and Bun, retaining its **four HTTP/2 reason-phrase
skips**. No assertions are adapted. Local differential tests share VPM primitives;
the original suite's upstream control uses the pinned complete upstream stack.

[Verification record](../../scripts/finalhandler-conformance/verification.json)
records tests, the initial non-reproducing Bun control failure and benchmark hashes.
Express/Functions Framework integration and the exact HTTP archive gate verify
actual callers, ESM/CommonJS entries and TypeScript declarations.

## Performance

```sh
npm --prefix scripts/finalhandler-conformance ci --ignore-scripts
node packages/vfinalhandler/bench/compare.cjs
bun packages/vfinalhandler/bench/compare.cjs
```

[Node](bench/results/node.json) and [Bun](bench/results/bun.json) records compare
complete dependency stacks in separate processes: four pairs, two same-upstream
controls, hashes and untimed output checks. Each call creates a completed request
and in-memory response. Network I/O, request draining and application routing are
outside this measurement. Medians in nanoseconds are upstream / VPM:

| Case | Node 24 | Bun 1.4.4 |
| --- | ---: | ---: |
| short 404 | 843 / 1,398 | 842 / 1,078 |
| long 404 | 31,580 / 12,350 | 62,526 / 13,998 |
| production error | 645 / 773 | 702 / 906 |
| development stack | 2,940 / 3,051 | 2,588 / 2,821 |
| HEAD error | 631 / 766 | 698 / 920 |

Long 404 generation is faster (about 2.6× on Node and 4.5× on Bun). Short 404s
remain slower, about 66% on Node and 28% on Bun. Production/HEAD errors retain
about 20–32% overhead; development stacks are 4–9% slower. All measured directions
cleared the control/process spread. The guarded response ownership, framing and
cleanup checks remain enabled. No application throughput gain is claimed.
[Historical shared-process measurements](bench/HISTORY.md) are retained separately.

## Packaging and provenance

Version **2.1.1** matches the upstream target. No consumer release yet. The HTTP
archive gate builds and checks its complete VPM dependency closure with fresh and
frozen npm/Bun installs. Installing only a local vfinalhandler archive requires
explicitly providing its VPM dependencies as well.

The runtime is independently written: response ownership/draining lives in
[index.js](index.js), preparation and HTML/header output in [response.cjs](response.cjs).
[PROVENANCE.json](PROVENANCE.json) pins comparison source and tests.
Original runtime fixtures are excluded from archives. [LICENSE](LICENSE) retains
MIT notices.
