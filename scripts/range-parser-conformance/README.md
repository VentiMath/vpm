# Range parser acceptance

The committed archive is the full `jshttp/range-parser` source at the 2.0.0 commit recorded in [fixture.json](fixture.json), verified by SHA256 before extraction. `run.cjs` runs all 117 upstream assertions unchanged on Node 24 and Bun 1.4.4. `--upstream` verifies the pinned control. Only module imports and the test-runner assertion adapter change; no expectations are altered. Dependencies and implementations remain test-only.

Local regressions additionally exercise strict range units, getter snapshots, unsafe combining inputs, explicit legacy callers, 5,000 generated current headers, and a 2,000-case byte-set model. Packed-install tests are in [the HTTP gate](../express-conformance/archives.cjs).
