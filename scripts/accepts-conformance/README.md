# accepts conformance

The checked-in, SHA-256-verified official 2.0.0 source archive runs its complete
Mocha suite with only the public entry redirected. No assertions are changed.
Pinned npm controls run the same suite; tests and dependencies never ship.

```sh
npm --prefix scripts/accepts-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/accepts-conformance/run.cjs --upstream
node scripts/accepts-conformance/run.cjs
bun scripts/accepts-conformance/run.cjs
```

Node 24.22.1 and Bun 1.4.4: 32 pass. The package tests separately cover
intentional stricter media/offer validation, own headers, mutation, and deterministic ties.
