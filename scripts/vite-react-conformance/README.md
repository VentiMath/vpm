# Vite application checks

## React

Compare [vvitejs-plugin-react](../../packages/vvitejs-plugin-react) with @vitejs/plugin-react 6.4.0 using Vite 8.4.6 and React 19.3.1. Both sides use the same installed compiler and workspace Emotion JSX runtime. The application configuration uses `jsxImportSource: "vemotion-react"`. Moving its existing Vite 6 installation to Vite 8 is a separate adoption step.

From the workspace root with dependencies installed, run

```sh
npm --prefix scripts/vite-react-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/vite-react-conformance/react.cjs
bun scripts/vite-react-conformance/react.cjs
node scripts/vite-react-conformance/browser.cjs
```

The contract covers 12 configurations and 36 TSX transforms with mapping checks. Two in-memory production builds include the Emotion runtime and retain the component in the source map. Both exclude refresh code. The Chrome check starts isolated local servers and checks the SSR transform, computed CSS, clicks, DOM identity, state and remounting across real file edits. Set `CHROME_BIN` if needed. On an explicit reset comment the upstream control keeps the clicked count. The VPM runtime remounts the component and clears that state.

In a separate application check, both plugins produced the same Oxc output and source map mappings for 1,044 TSX inputs in each mode on Node and Bun. The VPM wrapper recognized 1,002 instrumented inputs in development and zero in production. This comparison precedes the browser-specific code appended after compilation. The application sources are outside the public fixtures.

[Benchmarks](../../packages/vvitejs-plugin-react/bench/results) isolate factory creation, Vite config resolution and the shared Oxc transform. Factory setup is a small one-time cost. Config resolution varied between runs, and these measurements do not establish an end-to-end build improvement.
