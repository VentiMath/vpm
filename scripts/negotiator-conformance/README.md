# negotiator conformance

The checked-in, SHA-256-verified official 1.1.0 source archive runs its complete
Mocha suite with only the public entry redirected. No assertions are changed.
Pinned npm controls run the same suite; tests and dependencies never ship.

```sh
npm --prefix scripts/negotiator-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/negotiator-conformance/run.cjs --upstream
node scripts/negotiator-conformance/run.cjs
bun scripts/negotiator-conformance/run.cjs
```

Node 24.22.1 and Bun 1.4.4: 253 pass, 3 upstream skips. The package tests separately cover
intentional stricter media/offer validation, own headers, mutation, and deterministic ties.
