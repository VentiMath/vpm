# Vite file discovery comparisons

The controls reproduce VentiMath's build dependency versions at
`ab2d7a74`. Install them once from the repository root.

```sh
npm --prefix scripts/vite-files-conformance ci --ignore-scripts --no-audit --no-fund
```

## Path filters

[vpicomatch](../../packages/vpicomatch) is compared with 4.0.7
on 54,868 combinations of paths, patterns and options, 952 grouped file
selections and separate scan checks.
The test checks Vite 8.4.6's own file exclusions, including mixed-case
certificate extensions, dotfiles and ordinary files that must stay visible.
Rollup pluginutils 5.3.0 and tinyglobby 0.2.17 exercise path filtering in
isolated dependency trees. The production bundle and the dev transform
must agree on the files selected for an eager raw import with exclusions.
Only development exercises the JavaScript glob path on Vite 8, so counters
are checked around that transform independently of the production build.

A separate run used all 2,678 tracked source paths from the application
with placeholder contents. Each runtime compared 27 results. To replay
this check, set VPM_SOURCE_LIST to a newline-separated list of relative
paths. The synthetic bundle runs in the default fixture only.

Replacing picomatch alone for the production build preserved all 975
files by SHA-256. Before adopting an override, retire the optional Parcel
watcher by converting the 16 editor stylesheets to CSS and removing Sass.
The watcher uses `makeRe`, which is outside the VPM matcher. That cleanup
alone preserved the build and removed 47 entries from the root lockfile.

```sh
node scripts/vite-files-conformance/picomatch-contract.cjs
bun scripts/vite-files-conformance/picomatch-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vpicomatch scripts/vite-files-conformance/picomatch-contract.cjs
```

[Filter timings](../../packages/vpicomatch/bench/results) compare the
installed 4.0.7 with VPM. Extensions, nested globs and Vite exclusions
measure twelve paths per sample. The SVG case creates and applies a filter
to one module. The scan case splits a route pattern once.

## Directory discovery

[vfdir](../../packages/vfdir) runs 608 direct comparisons with fdir 6.5.0
per runtime, including pruning, depth, directory-only output, relative
paths, symlink aliases and Vite-style globs. The caller test then replaces
both fdir and picomatch together. A separate counter confirms the Vite
development transform performs a walk through vfdir. The application path replay
matched all 27 results on each runtime across 32 walks with both packages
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

[vtinyglobby](../../packages/vtinyglobby) matches the 0.2.17 control for
33 discovery cases and an escaped parenthesized route. The Vite dev
transform invokes the installed glob entry. The production comparison
checks the output of Rolldown separately. The app has no direct
`import.meta.glob` calls. Replaying 2,678 source filenames gives 27
observations on each runtime without publishing application sources.

The development dependency scan records the HTML inputs that Vite passes
to Rolldown. It selects the root and nested page and excludes build output,
coverage, tests and node_modules.

```sh
node scripts/vite-files-conformance/tinyglobby-contract.cjs
bun scripts/vite-files-conformance/tinyglobby-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vtinyglobby scripts/vite-files-conformance/tinyglobby-contract.cjs
```

[Benchmarks](../../packages/vtinyglobby/bench/results) compare 0.2.17 to VPM
on a 196-file fixture. Each operation includes planning and walking. Tree
creation and validation happen outside timing.

## Vite 8 build release

This group has five overrides and no direct runtime dependencies to add
to the app. The original import names belong to Vite, Lightning CSS and
Rolldown. All nine archives have VPM names. The build shares the
vsource-map-js URL from the Tailwind release.

```sh
node scripts/pack-app-release.cjs --family vpostcss --ref HEAD --tag vpostcss-8.5.35 --out /tmp/vpostcss-8.5.35
node scripts/check-app-release.cjs /tmp/vpostcss-8.5.35
```

The verifier resolves each package from its actual caller, checks the
manifest and source hashes, reinstalls with a frozen lock, then uses Node
and Bun to build a Vite project and request modules in development.
The fixture checks CSS asset URLs, source maps and eager glob selection.
Before publication Bun needs the unpublished glob archives unpacked
over its locked hosts. After publication run the verifier with
`--published` to check every public download and install directly with
both package managers.

Remove Sass and its watcher before adopting this group. The picomatch
scope excludes regex generation for watcher ignores and custom
string-valued Vite `assetsInclude` rules.
