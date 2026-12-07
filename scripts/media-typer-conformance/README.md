# Media-typer acceptance

The hashed original 2.0.0 source archive supplies all 37 tests. The harness replaces
Vitest's runner and its `toBe`/`toThrow` assertions with Mocha and Node assert;
test inputs remain unchanged. Upstream control uses the pinned npm package.

```sh
npm --prefix scripts/media-typer-conformance ci --ignore-scripts
node scripts/media-typer-conformance/run.cjs --upstream
node scripts/media-typer-conformance/run.cjs
bun scripts/media-typer-conformance/run.cjs --upstream
bun scripts/media-typer-conformance/run.cjs
node scripts/media-typer-conformance/run.cjs --unadapted
```

The sole [adaptation](adapt.cjs) expects empty suffix formatting to preserve `+`,
matching the parsed value. The unadapted VPM run therefore fails exactly this one
assertion. No tests are skipped. Local tests cover the other deliberate differences
(strict argument types, punctuation suffix round trips and combined subtype length)
and legacy caller behavior. [Verification](verification.json).
