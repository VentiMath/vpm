# Babel module helpers

From the workspace root run `npm --prefix scripts/babel-modules-conformance ci --ignore-scripts`. The test fixture pins Babel core 7.29.0, the CommonJS transform at 7.29.7 and both module helper versions present in the tooling graph. None of these controls ship with the packages.

## Imports

Run `node scripts/babel-modules-conformance/imports.cjs` and repeat with Bun. The 160 cases compare generated output or rejection across scripts, modules, import forms, interop modes, placement and name collisions. Extra cases check type-only imports, live call context and two control differences. The controls can emit an unquoted name with punctuation or add a named binding to an attributed JSON import. The VPM outputs are reparsed.

The benchmarks include Babel parsing, insertion and generation. They measure a transformation workload rather than page execution.
