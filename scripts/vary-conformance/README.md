# Vary acceptance

The full `jshttp/vary` source archive at the 2.0.0 commit in [fixture.json](fixture.json) is checked by SHA256 before extraction. All 78 tests run unchanged on Node 24 and Bun 1.4.4, with `--upstream` selecting the pinned control. Imports and assertion-runner glue are adapted; no runtime expectation changes. The erased `expectTypeOf` assertion is separately compiled as the real `ServerResponse` assignment in [the public type consumer](../../packages/vvary/test/types.ts).

Local tests add 3,000 generated current operations, existing legacy cases, header-injection and accessor regressions. The source archive and npm comparison implementation are excluded from runtime packages.
