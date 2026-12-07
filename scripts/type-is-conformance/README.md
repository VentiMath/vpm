# Type-is acceptance

The hash-checked [original 3.0.0 source archive](fixture.json) supplies all 311
tests. The harness replaces Vitest's runner/assertions with Mocha and Node assert;
test inputs and expectations remain unchanged. The control uses the pinned npm
package and its content-type dependency. No behavioral adaptations or skips.

```sh
npm --prefix scripts/type-is-conformance ci --ignore-scripts
node scripts/type-is-conformance/run.cjs --upstream
node scripts/type-is-conformance/run.cjs
bun scripts/type-is-conformance/run.cjs --upstream
bun scripts/type-is-conformance/run.cjs
```

Twenty-one package tests separately exercise current and legacy APIs, generated
matches, inherited headers/parameters, callbacks and malformed inputs. Shared
HTTP gates verify the explicit legacy adapter through Express and body-parser,
including packed npm/Bun installs and TypeScript 7 consumers.
[Verification and benchmark records](verification.json).
