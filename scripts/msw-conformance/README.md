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
