# Content-Type acceptance

The pinned MIT-licensed `content-type` 3.1.1 source archive is hashed before
extraction. The original parse, format and validation suites run under Mocha;
the harness replaces Vitest's runner/`it.each` and uses Node's non-strict assert
to match the original Chai deep-equality treatment of object prototypes.
Test inputs and expected parse/format/validation behavior are retained.

```sh
npm --prefix scripts/content-type-conformance ci --ignore-scripts
node scripts/content-type-conformance/run.cjs --upstream
node scripts/content-type-conformance/run.cjs
bun scripts/content-type-conformance/run.cjs --upstream
bun scripts/content-type-conformance/run.cjs
node scripts/content-type-conformance/run.cjs --unadapted
```

Both runtimes pass 127 upstream-control and 127 VPM cases. The last command
intentionally fails five assertions: VPM redacts invalid type/name/value text
from its errors. [adapt.cjs](adapt.cjs) changes only those five message patterns
and asserts each original marker is unique. There are no skipped tests.

The runtime adds bounded validators, explicit argument validation and directly
isolated parameter dictionaries. Local tests retain 2.1.0 compatibility for the
existing HTTP callers and check all UTF-16 code units against 3.1.1 validators.
`VPM_CONTENT_TYPE_ENTRY` can select an installed archive. The shared HTTP archive
gate covers both runtimes, npm/Bun fresh/frozen installs, module identity, and
TypeScript consumers. [Verification record](verification.json).
