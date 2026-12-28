# Babel syntax plugin checks

From the repository root, install both sets of test controls.

```sh
npm --prefix scripts/babel-plugin-utils-conformance ci --ignore-scripts
npm --prefix scripts/babel-syntax-conformance ci --ignore-scripts --legacy-peer-deps
```

The first fixture supplies Babel core 7.29.0 and the TypeScript preset. This fixture pins the syntax plugins at 7.29.7 and the standalone parser at 7.29.0. Its peer installation is disabled to avoid pulling in a second core. Only the VPM declaration helper is needed by the plugin packages at runtime.

## JSX

Run `node scripts/babel-syntax-conformance/jsx.cjs` and repeat with Bun. Compare parsed trees, syntax errors and offsets, emitted code and source mappings against the 7.29.7 and 7.29.17 JSX plugins. The cases include TS versus TSX preset selection, type assertions and existing JSX flags. The repeated-setup checks distinguish a redundant parser entry from a change to the resulting tree.

## TypeScript

Run `node scripts/babel-syntax-conformance/typescript.cjs` and repeat with Bun. The parser cases compare plugin lists, complete trees and error locations. Six regression cases seed TypeScript as either a string or a tuple. In the control, the existing entry prevents declaration mode from taking effect and allows two ambiguous forms in strict module mode. The tests verify the corrected behavior and repeat each setup.

For integration, the harness substitutes the syntax plugin in the unmodified TypeScript transform and loads that transform through the TypeScript preset. It verifies that the new hook ran for each file and compares emitted code and source mappings or rejection reasons and offsets for TS, TSX, MTS and CTS. No application plugin configuration is changed by these checks.
