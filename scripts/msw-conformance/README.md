# Browser mock comparisons

Install both fixtures from the repository root with
`npm ci --prefix scripts/testing-library-conformance --ignore-scripts`
and `npm ci --prefix scripts/msw-conformance --ignore-scripts`.
Use Node and Bun for the contracts and Node with `--chrome` for the browser
checks. Set `CHROME_BIN` if the browser is outside its usual location.

## Request matching

`interceptors.cjs` compares the original MSW 2.7.5 route matcher before and
after substituting the URL helper. It checks origins, ports, search parameters,
fragments and encoded identifiers. It also compares 20 Fetch responses across
four HTTP methods against interceptors 0.37.6. The Chrome scene runs offline.

## Worker lifecycle

Run `handlers.cjs` on both runtimes to compare 100 synthetic HTTP handlers,
54 matching cases and 24 JSON responses with MSW 2.7.5. The method counts
reflect the application adapter. The request paths and records are examples.

Run `node scripts/msw-conformance/handlers.cjs --chrome` for the loopback
browser check. A fresh context compares upstream with its original script,
VPM with that same script, VPM with the independent script, and VPM without
service workers. The flow covers create, read, update, delete, encoded IDs,
query strings, concurrent responses, custom headers, missing records and
passthrough bodies. The VPM scenes also check duplicate starts, stop and
restart. A second tab checks that an inactive window still reaches the server.
