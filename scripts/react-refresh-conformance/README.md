# React Fast Refresh in Vite

The test-only install pins Babel 7.29.0, Vite 6.4.1, @vitejs/plugin-react
4.4.1 and both react-refresh controls, 0.17.0 and 0.19.0. From the repository
root with workspace dependencies installed, run the following checks.

```sh
npm --prefix scripts/react-refresh-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/react-refresh-conformance/contract.cjs
bun scripts/react-refresh-conformance/contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vreact-refresh scripts/react-refresh-conformance/contract.cjs
node scripts/react-refresh-conformance/browser.cjs
```

The contract compares component identities, hook signatures, reset flags
and custom hook references. It executes a wrapped component and checks
development output, source maps, server rendering, production builds and
disabled hot updates through the unmodified Vite plugin. Each run creates
an isolated resolution tree and checks the resolved Babel plugin path.

The browser check needs Chrome (set CHROME_BIN if necessary). It runs a
local Vite server with React 19.3.1 and the vemotion-react JSX runtime.
A button click changes the count. Editing the label keeps the count and
the button node. Adding a hook or requesting a reset remounts the button
and clears its state. All edits must leave the original page loaded.

## Optional checkout comparison

```sh
node scripts/react-refresh-conformance/compare-checkout.cjs /path/to/checkout 9b18876183a2ed866ddbb1d249c24343ab390a58
```

The comparison reads committed JSX and TSX files under src without
loading project configuration or executing the application. Across 1,248
files the two controls and VPM matched on 2,321 component registrations,
1,403 signature associations and 1,248 signature handles. It compares
the callback data independently of generated variable names and placement.
The live editing check uses a separate synthetic component.

[Benchmarks](../../packages/vreact-refresh/bench/results) measure Babel
parsing, transformation and code generation on four synthetic TSX modules
against 0.17.0. They exclude browser rendering and file watching.
