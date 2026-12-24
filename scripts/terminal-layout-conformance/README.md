# Terminal layout checks

Run from the workspace root after linking the VPM workspaces. The fixture
installs are comparison controls only. Each check runs on Node 24 and Bun
1.4.4 and can also run from an isolated consumer of the local archives.

## Slicing

```sh
npm --prefix scripts/terminal-layout-conformance ci --ignore-scripts
node scripts/terminal-layout-conformance/slice.cjs
bun scripts/terminal-layout-conformance/slice.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vslice-ansi scripts/terminal-layout-conformance/slice.cjs
```

Compare column ranges against slice-ansi 10.0.1, then compare padding against
4.0.0 and run Ionic's own formatter with its original dependency and with
vslice-ansi. The harness substitutes at the module boundary and counts calls.
It exercises tables with headers, multiline cells, ANSI and wide characters.
