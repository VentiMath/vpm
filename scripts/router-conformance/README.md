# Router acceptance checks

`run.cjs --current` runs the unmodified Router 2.3.0 tests from commit
`d4f4d863778a4db895b71c55aa8c26d45f61cf03`; every file is verified against
`upstream-2.3.0.json`. `--upstream` selects the locked original implementation.
The default suite remains Router 2.2.0, with hashes in vrouter's provenance.
Only module entry/private-layer resolution is redirected; assertions are unchanged.

Node 24.22.1: 884 current tests pass. Bun 1.4.4: 883 pass and one OPTIONS *
request is pending because the native server rejects it before routing; upstream
has the same result. Intermittent ephemeral-server socket/mismatched-response failures were also observed
in unchanged upstream controls on the local host; see the [verification record](../express-conformance/rewrite-verification.json).
No retries, transport delays or changed HTTP assertions are part of the gate.

The current suite adds route inspection, immutable request-local matches and full
diagnostics-channel contracts. Local tests intentionally switch old private-layer
field assertions to the 2.3 match-result contract and require callable thenable
fulfillment callbacks. They retain the actual data/state correctness assertions.

```sh
npm --prefix scripts/router-conformance ci --ignore-scripts
node scripts/router-conformance/run.cjs --current
node scripts/router-conformance/run.cjs --current --upstream
bun scripts/router-conformance/run.cjs --current
bun scripts/router-conformance/run.cjs --current --upstream
node scripts/router-conformance/run.cjs
```
