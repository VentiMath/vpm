# Vite file discovery comparisons

The controls reproduce VentiMath's build dependency versions at
`9b188761`. Install them once from the repository root.

```sh
npm --prefix scripts/vite-files-conformance ci --ignore-scripts --no-audit --no-fund
```

## Path filters

[vpicomatch](../../packages/vpicomatch) is compared with 4.0.3 and 4.0.7
on 54,868 combinations of file paths, glob syntax and options. The scanner
targets 4.0.7. In particular, 4.0.3 omits a sole segment from parts.
The fixture also uses unmodified Rollup pluginutils 5.3.0, tinyglobby
0.2.15 and 0.2.17, and Vite 6.4.1 in temporary module trees. Counters
check the replacement is invoked. Vite builds an eager import.meta.glob
entry with a negative test-file pattern and raw imports.

A separate run used all 2,500 tracked src paths from the application with
synthetic contents. Each runtime compared 43 results, including the enabled
Vite file filters, against the site's dependency versions. The application
source and names are excluded from the public fixture. To repeat locally,
set VPM_SOURCE_LIST to a newline-separated list of relative source paths.
The synthetic Vite bundle runs in the default fixture only.

```sh
node scripts/vite-files-conformance/picomatch-contract.cjs
bun scripts/vite-files-conformance/picomatch-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vpicomatch scripts/vite-files-conformance/picomatch-contract.cjs
```

[Filter timings](../../packages/vpicomatch/bench/results) compare the
installed 4.0.3 with VPM. Extensions, nested globs and Vite exclusions
measure ten paths per sample. The SVG case creates and applies a filter
to one module. The scan case splits a route pattern once.
