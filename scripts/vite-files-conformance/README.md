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

## Directory discovery

[vfdir](../../packages/vfdir) runs 604 direct comparisons with fdir 6.5.0
per runtime, including pruning, depth, directory-only output, relative
paths, symlink aliases and Vite-style globs. The caller test then replaces
both fdir and picomatch together. A separate counter confirms the Vite
build actually performs a walk through vfdir. The application path replay
matched all 43 results on each runtime across 64 walks with both packages
substituted. This exercises filename selection with placeholder contents.

```sh
node scripts/vite-files-conformance/fdir-contract.cjs
bun scripts/vite-files-conformance/fdir-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vfdir scripts/vite-files-conformance/fdir-contract.cjs
```

[Directory timings](../../packages/vfdir/bench/results) cover 160 files in
16 directories per process. They include constructing a new walker and
collecting the paths. Setup, sorting and checking the selected files run
outside timing. The relative walks prune one directory, follow links and
keep non-test TSX files.

## Vite glob discovery

[vtinyglobby](../../packages/vtinyglobby) matches 33 synchronous and
asynchronous selections against the installed and current lines. A
separate case records an upstream difference. An escaped route group
returns three entries on 0.2.17 and VPM, and none on 0.2.15.

The instrumented Vite build resolves tinyglobby to the VPM entry and
checks that discovery ran. Vite uses this API internally for HTML entries,
package paths and CSS dependencies. The fixture also uses a synthetic
import.meta.glob entry. The application has no direct calls to that API.
Replaying the 2,500 tracked source filenames at 9b188761 with placeholder
contents covers 27 filter and discovery observations per runtime. The
matrix uses 0.2.17 for the route comparison. No private source is shipped.

```sh
node scripts/vite-files-conformance/tinyglobby-contract.cjs
bun scripts/vite-files-conformance/tinyglobby-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vtinyglobby scripts/vite-files-conformance/tinyglobby-contract.cjs
```

[Benchmarks](../../packages/vtinyglobby/bench/results) compare 0.2.15 to VPM
on a 196-file fixture. Each operation includes planning and walking. Tree
creation and validation happen outside timing.
