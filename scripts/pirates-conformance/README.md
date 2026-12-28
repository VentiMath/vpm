# CommonJS loader comparisons

Install the controls with `npm ci --ignore-scripts` here and in [the Babel fixture](../babel-plugin-utils-conformance). Run `node scripts/pirates-conformance/register.cjs` and repeat with Bun. The suite uses a temporary directory and removes it on exit.

The comparison runs 41 module loads against each of [vpirates](../../packages/vpirates) and pirates 4.0.7. It covers extension aliases, path filtering, dependency handling, wrapper order and registration cleanup. Three probes show stale handlers in the control after out-of-order removal, duplicate extension registration or a partially invalid extension list. VPM restores the previous state in each case.

The integration loads the unchanged Babel Register 7.29.7 hook and local client with each hook package. It selects TS and TSX with the default Babel extensions plus the two TypeScript suffixes used by the jscodeshift worker. A compiler visitor replaces a marker so a runtime that executes the input without Babel cannot silently pass. Both sides use VPM's CommonJS plugin.

On Node the suite also exercises default export syntax. On Bun 1.4.4 an unhandled TSX file falls through to the JavaScript loader in pirates and fails on an interface before Babel runs. The test verifies that failure and uses plain JavaScript in that control file for the registration comparison. VPM compiles the typed TSX input on both runtimes. Native ESM loading remains outside the hook contract.

The [benchmarks](../../packages/vpirates/bench/results) measure registering and removing eight extensions and dispatching through a small in-memory loader. The results exclude file reads and Babel compilation. Astryx's direct jscodeshift parser usage does not require the worker's compile hooks.
