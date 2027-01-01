# Vite application checks

## React

Compare [vvitejs-plugin-react](../../packages/vvitejs-plugin-react) with @vitejs/plugin-react 6.4.0 using Vite 8.4.6 and React 19.3.1. Both sides use the same installed compiler and workspace Emotion JSX runtime. The application configuration uses `jsxImportSource: "vemotion-react"`. The application now pins Vite 8 and vvitejs-plugin-react.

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

## Filters

After installing this fixture, run `node filters.cjs` and `bun filters.cjs`.
Each run resolves unchanged Vite 8.4.6 and Rolldown 1.6.0 installations against
either @rolldown/pluginutils 1.1.2 or [vrolldown-pluginutils](../../packages/vrolldown-pluginutils).
Both build a small React application using the VPM plugin and Emotion. The checks
compare generated code, hook selections, included modules and source map coverage.
Rolldown gives the queried TSX file a JavaScript module type, so the fixture checks
both the TSX-only hook and the broader hook. A separate comparison runs eight
transforms through the upstream React plugin, which also uses the query helpers.

The public matrix covers 7,776 filter decisions per runtime. It reproduces
the global-regex state difference separately. A local comparison exercised
three filters and four URL variants against 2,678 application sources.
Set `VPM_SOURCE_LIST` to a newline-delimited file of relative source paths
to replay the filters without loading the application code.
All 32,136 decisions matched on both runtimes. The
[benchmarks](../../packages/vrolldown-pluginutils/bench/results) isolate filter
construction and evaluation from the compiler.

## Libc

Install the main fixture above and run the additional native checks from the workspace root.

```sh
npm --prefix scripts/vite-react-conformance/native ci --ignore-scripts
node scripts/vite-react-conformance/libc.cjs
bun scripts/vite-react-conformance/libc.cjs
```

The harness intercepts the native package requested by the unchanged Lightning CSS
1.33.0 and @parcel/watcher 2.6.0 entry points. Twelve simulated Linux cases
cover x64, arm64 and arm with glibc and musl. An additional ARM fixture removes
both fallback sources to check direct 32-bit interpreter detection.

On the host, the harness installs each caller beside the candidate detector,
checks native CSS output and source maps, and checks that the watcher reports
a new stylesheet using its brute-force snapshot backend. This exercises native
binding loading and filesystem snapshots. The CSS transform targets Edge 88,
Firefox 78, Chrome 88 and Safari 14. The check requires the `:is()` selector
to survive minification and the generated map to contain mappings.

The [benchmarks](../../packages/vdetect-libc/bench/results) measure the first
family lookup with an in-memory Linux file and a fresh detector, holding compiled
code and helper modules constant. Other cases measure reuse and host lookups.
They exclude disk latency, native compilation and overall build time.
