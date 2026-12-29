# CommonJS loader comparisons

Install the controls with `npm ci --ignore-scripts` here and in [the Babel fixture](../babel-plugin-utils-conformance). Run `node scripts/pirates-conformance/register.cjs` and repeat with Bun. The suite uses a temporary directory and removes it on exit.

The comparison runs 41 module loads against each of [vpirates](../../packages/vpirates) and pirates 4.0.7. It covers extension aliases, path filtering, dependency handling, wrapper order and registration cleanup. Three probes show stale handlers in the control after out-of-order removal, duplicate extension registration or a partially invalid extension list. VPM restores the previous state in each case.

The integration loads the unchanged Babel Register 7.29.7 hook and local client with each hook package. It selects TS and TSX with the default Babel extensions plus the two TypeScript suffixes used by the jscodeshift worker. A compiler visitor replaces a marker so a runtime that executes the input without Babel cannot silently pass. Both sides use VPM's CommonJS plugin.

On Node the suite also exercises default export syntax. On Bun 1.4.4 an unhandled TSX file falls through to the JavaScript loader in pirates and fails on an interface before Babel runs. The test verifies that failure and uses plain JavaScript in that control file for the registration comparison. VPM compiles the typed TSX input on both runtimes. Native ESM loading remains outside the hook contract.

The [benchmarks](../../packages/vpirates/bench/results) measure registering and removing eight extensions and dispatching through a small in-memory loader. The results exclude file reads and Babel compilation. Astryx's direct jscodeshift parser usage does not require the worker's compile hooks.

## kind-of

Run `node scripts/pirates-conformance/kind.cjs` and repeat with Bun after installing this directory's locked dependencies. The fixture uses the two cloning libraries under Babel Register 7.29.7. It binds [vkind-of](../../packages/vkind-of) into both libraries, compares 76 labels with kind-of 6.0.3 and exercises 36 clone operations. Two more cases demonstrate nested records shared by the control when their methods resemble a generator or an arguments object.

The worker check runs Babel Register's own option copying in both synchronous and asynchronous transforms. It checks callback identity, independent configuration objects, matching code and mappings, and ignored files. The [benchmark](../../packages/vkind-of/bench/results) times mixed classification, binary and collection values, and a complete copy of a representative worker configuration. It excludes compilation.

## is-plain-object

Run `node scripts/pirates-conformance/plain.cjs` and repeat with Bun. The comparison targets the callable is-plain-object 2.0.4 dependency of clone-deep 4.0.1. It checks 40 records and other inputs against the control, then installs both [vis-plain-object](../../packages/vis-plain-object) and [vkind-of](../../packages/vkind-of) in the unchanged callers. The same worker checks run with both VPM packages.

The suite compares 256 combinations of inherited options, frozen records, cross-realm objects, class instances, callbacks, regular expressions and dictionaries. It checks equality and reference sharing separately. In the control an instance with an `isPrototypeOf` method causes its constructor to run again during copying. Another input has a constructor getter which throws when the control reads it. The VPM pair preserves each input by reference.

The [benchmark](../../packages/vis-plain-object/bench/results) isolates the plain-record check in two batches. It also times copies with only the predicate replaced and with both VPM classifiers. The caller, input shape and cloning algorithms are the same in each comparison. These measurements cover a transitive development tool and give no estimate of site rendering performance.

## shallow-clone

After installing the locked controls here, run `node scripts/pirates-conformance/shallow.cjs` and repeat with Bun. The fixture compares [vshallow-clone](../../packages/vshallow-clone) with shallow-clone 3.0.1 on 162 inputs. For patterns it checks flags, source, match result and position before and after execution. These comparisons include 120 combinations of pattern, flags and initial position.

Separate checks cover intentional changes. The control changes a copy's prototype when the source has an enumerable `__proto__` key, wraps primitive symbols and consults the source constructor on five built-in inputs. VPM preserves the key as data, keeps the primitive and copies those built-ins even with a throwing constructor getter.

The worker check binds just this package into the unchanged clone-deep 4.0.1 and compares Babel Register's synchronous and asynchronous results. The [benchmarks](../../packages/vshallow-clone/bench/results) time individual operations on a worker record, plugin list, ignore pattern and numeric subview.

## clone-deep

Run `node scripts/pirates-conformance/deep.cjs` and repeat with Bun. Install the controls in this directory and in [the Babel fixture](../babel-plugin-utils-conformance). The fixture swaps the entire copy operation between clone-deep 4.0.1 and [vclone-deep](../../packages/vclone-deep). Both run the same 256 combinations used for the classifiers. Additional cases exercise duplicate inputs, the custom handler, an own `__proto__` field, a cycle and a sparse array.

The worker runs six JavaScript checks followed by ten TypeScript and TSX calls through the same Babel Register code with both synchronous and asynchronous entry points. The latter compare generated code, full source maps and ignored paths while holding the preset and CommonJS plugin fixed.

The [benchmarks](../../packages/vclone-deep/bench/results) compare copying a representative jscodeshift worker configuration, nested plugin settings, ignore expressions and callbacks. They exclude parsing, generation, disk I/O and cache access.

## pkg-dir

After installing this directory's locked controls, run `node scripts/pirates-conformance/pkg.cjs` and repeat with Bun. The test compares [vpkg-dir](../../packages/vpkg-dir) against pkg-dir 3.0.0 on 51 lookup cases. Each case checks the synchronous and asynchronous results, then runs the same find-cache-dir 2.1.0 with each root finder. Temporary workspaces exercise relative starts, missing descendants and the addition and removal of nested manifests.

In a separate regression the control accepts a directory named `package.json`. VPM continues to the enclosing package, keeping the cache at the actual package root. The [benchmarks](../../packages/vpkg-dir/bench/results) time repeated lookups in a temporary workspace at the root and four levels below it. They include the filesystem probes and exclude fixture setup and teardown.

## find-cache-dir

After installing this directory's locked controls, run `node scripts/pirates-conformance/cache.cjs` and repeat with Bun. The test compares [vfind-cache-dir](../../packages/vfind-cache-dir) with find-cache-dir 2.1.0 on 48 combinations of working directory, file set and cache name, including three thunk calls per combination. It checks recursive creation separately. Two deliberate differences cover a single filename and a name with a parent segment.

The cache and transform workers from Babel Register 7.29.7 run with each implementation in a temporary workspace. A transform counts visitor calls. A fresh process must reuse the saved code and mappings without visiting the input again. The checks cover nested packages, an explicit cache path, the home fallback and disabled caching. In the disabled case both processes must transform the file and neither may save it.

The [benchmarks](../../packages/vfind-cache-dir/bench/results) include directory lookup and a separate case for ensuring an existing directory. They exclude Babel transformation and reading or writing cache entries.

## source-map

Install the pinned controls with npm ci in this folder and in its recast subfolder. Run `node scripts/pirates-conformance/map.cjs` and repeat with Bun. The fixture runs Recast 0.23.12's line mapper and composition utility with source-map 0.6.1 and [vsource-map](../../packages/vsource-map). It compares code, mappings, source text and original positions in two passes over 72 cases. Those include non-ASCII text, tabs, different indentation, source names and both lookup biases. A separate check covers unmapped gaps and 15 root and map URL combinations.

The [measurements](../../packages/vsource-map/bench/results) time Recast line printing and composition separately. A fixed map with 24 lines and 30 segments per line exercises first and repeated lookups. These timings exclude parsing and the rest of the build.

A separate local check used the 204 JavaScript and TypeScript family files under the application's tools directory that were at most 12,000 bytes each (1,135,950 bytes total). Both runtimes matched the control's line output, first map and second-pass composition. Only text was passed to the line mapper. The check did not execute the files.

## source-map-support

Run `node scripts/pirates-conformance/support.cjs` and repeat with Bun after installing the locked controls in this folder. Each implementation runs in its own process. The real Babel Register 7.29.7 hook installs its map provider once. The checks compare 12 errors from JavaScript, TS and TSX filenames in ordinary and compact output, with both a real require and original text passed directly to the hook. Each mapped position is checked against source-map 0.6.1.

The original input throws on line 6, column 11. On Bun 1.4.4, the CommonJS loader rewrites the module before Babel receives it. Both implementations point to line 4 of the intermediate module in that case. The direct-input path checks the original coordinates and source excerpt on both runtimes.

A separate regression queries a filename before a map exists, supplies a map, then replaces it. The control keeps the miss and also retains the first successful mapping on a second filename. [VPM](../../packages/vsource-map-support) observes both changes. The [measurements](../../packages/vsource-map-support/bench/results) use a single Babel-style provider per worker and time cached hits, misses and a formatted error stack separately.

## json5

With the locked controls installed in this directory, run `node scripts/pirates-conformance/json.cjs` and repeat with Bun. The checks compare [vjson5](../../packages/vjson5) with JSON5 2.2.3 on 576 combinations of keys, values and separators. Babel Core 7.29.0's real configuration reader also loads 13 temporary files with each parser. The checks cover valid options, schema removal, invalid syntax, missing content and rejected top-level values.

The [benchmarks](../../packages/vjson5/bench/results) time parsing a commented configuration, strict JSON options and 64 overrides. These measure a parser available to the build tools. The jscodeshift worker disables external configuration.

## babel-register

Install the locked controls in this directory and in worker-control. Run `node scripts/pirates-conformance/hook.cjs` and repeat with Bun. The worker fixture pins jscodeshift 17.3.0 and its direct dependencies to the application lockfile. Its CommonJS modules run in temporary projects with a separate process and cache per scenario.

The unmodified worker rewrites a TSX file with JavaScript, TypeScript and TSX transforms. First replace only @babel/register 7.29.7 with [vbabel-register](../../packages/vbabel-register), then replace all five transform plugins and the TypeScript preset with VPM packages too. The JS transform keeps the Flow preset. Bun preprocesses the control's TSX module, so the common comparison uses JavaScript-compatible syntax there. The VPM combination also runs a typed TSX module.

The tests check ignored paths, replacement and removal, recovery after a syntax error, cached stack locations, both opt-outs, corrupt cache recovery and cross-process reuse. When an edit preserves the timestamp, the control serves stale code. VPM compares compiler input and returns the updated result. VPM also isolates registered plugin options from later caller mutations.

The [benchmarks](../../packages/vbabel-register/bench/results) use the same Babel Core peer, TypeScript preset and plugins on both sides. They measure registration, actual TypeScript loads with and without the transform cache, and ignored files. The runtime module cache is cleared for each timed load. A visitor counter checks when compilation runs. The Astryx CLI calls jscodeshift's parser API directly. The optional worker is a separate supported path and these measurements do not represent application startup.

## graceful-fs

Run `node files.cjs` and `bun files.cjs` after installing the locked worker-control, fs-extra-conformance, tailwind-resolve-conformance and testing-library-conformance/leaves fixtures. Compare [vgraceful-fs](../../packages/vgraceful-fs) with graceful-fs 4.2.11 through the unchanged jscodeshift runner and worker, the enhanced-resolve default filesystem, jsonfile and both fs-extra filesystem adapters. The batch checks discovery, filtering, 24 reads, skip and no-change statuses, and 22 atomic rewrites. The Unix Node check temporarily caps a child process at 80 descriptors and releases them through native fs while 24 reads are waiting.

The [benchmarks](../../packages/vgraceful-fs/bench/results) exercise one real worker source read, a directory listing and 24 concurrent reads. They measure ordinary warm filesystem operations. Exhaustion and recovery are correctness checks.

## neo-async

Run `node each.cjs` and `bun each.cjs` after installing the worker-control fixture. Compare [vneo-async](../../packages/vneo-async) against neo-async 2.6.2 in 1,024 deterministic schedules covering arrays, records, sets, early completion, failures and out-of-order callbacks. Compare the unchanged jscodeshift batch with the reference pair, the VPM iterator alone, then both VPM implementations.

The [benchmarks](../../packages/vneo-async/bench/results) isolate callback dispatch for empty, 24-file and 50-file batches, including a microtask per file in the queued case. The worker sends chunks of up to 50 files when splitting work between processes. These numbers exclude filesystem reads and rewriting.

## tmp

Run `node temp.cjs` and `bun temp.cjs` with the locked worker-control fixture installed. Feed local transform bytes to the pinned jscodeshift download handler through a stand-in HTTPS response. Check that the real runner writes and closes the file, loads the transform, processes the same 24 inputs and removes the temporary file on normal exit. A separate file marked for retention must survive. Compare reuse of a closed descriptor and replacement of a pathname in isolated temporary directories.

The [vtmp benchmarks](../../packages/vtmp/bench/results) time exclusive creation, cleanup and the runner's write and close pattern. Explicit removal keeps disk use bounded. Network and compilation time are excluded.

## write-file-atomic

Run `node atomic.cjs` and `bun atomic.cjs` with worker-control installed. The jscodeshift runner and worker perform 22 actual replacements in a 24-file batch. Compare the reference with [vwrite-file-atomic](../../packages/vwrite-file-atomic) alone, then exercise the download path with vtmp, vgraceful-fs, vneo-async and the VPM writer together. Verify the packed writer has exactly one runtime dependency, vsignal-exit, and the clean install has no imurmurhash.

Check byte views and text, a 20-write queue, simulated UUID collisions and a child exiting between creation and rename. On POSIX, the 5.0.1 reference fails to replace a file with a 255-byte basename and observes changes to a submitted buffer. The VPM writer replaces the long name and stores the original bytes.

The [benchmarks](../../packages/vwrite-file-atomic/bench/results) overwrite an existing file with the pinned worker source via the callback. jscodeshift uses the default flush. The separate no-flush comparison helps distinguish file synchronization time from other work.

## Babel plugin syntax Flow

`flow.cjs` checks the JavaScript syntax path of jscodeshift's Babel worker. The app installs the worker transitively. Calling its parser directly need not start a worker. After installing both `flow-control` and `worker-control` with `npm ci --ignore-scripts`, run `node flow.cjs` and `bun flow.cjs` from this directory.

For each plugin version (7.29.7 and 7.29.17), compare 162 ASTs or parser diagnostics and nine inherited transforms. Two additional runs show why explicit `all` must override a preconfigured value in either direction. For `invoke<T>(value)`, Babel parses a call with `all: true` and comparisons with `all: false` in the absence of a pragma.

## Babel plugin transform Flow strip types

After the same control installs, run `node strip.cjs` and `bun strip.cjs`. Each runtime checks 336 emitted code or diagnostic comparisons per plugin version, including directive modes, typed imports and exports, classes, casts, optional calls, JSX and malformed syntax. A separate execution check passes a nested cast through the actual preset and verifies a single side effect. Directive-like words and email addresses are intentional differences.

The worker comparison loads JavaScript with Flow annotations, TypeScript and TSX transforms using jscodeshift's own worker, first with the VPM register and plugin set, then with the upstream set. Both must produce the same TSX rewrite. Benchmarks measure Babel compilation of typed and untyped transform modules independently of worker startup.

## Worker ignore rules

The frontend lock reaches micromatch 4.0.8 through jscodeshift 17.3.0. Its file filter only needs `isMatch(path, patterns, { dot: true })`. Substituting [vpicomatch](../../packages/vpicomatch) at that boundary drops the need to port micromatch, braces and fill-range for this caller. The upstream CLI still installs them. No package alias or global override is needed for this experiment.

With `worker-control` installed, run `node ignore.cjs` and `bun ignore.cjs` here. The fixture exercises the original ignore-file reader, additional rules and actual runner. Both runs skip a matching TypeScript file, read 24 selected inputs and rewrite 22. Of 72,828 generated decisions, 72,776 match. The other 52 illustrate two differences outside the observed rules.

- `**/app{1..10}.tsx` matches a numeric range in VPM. The control misses 39 paths containing 3, 4 or 10 in that position.
- `!(foo).js` excludes the exact stem in VPM. The control also excludes 13 paths named `foo.test.js`.

For an optional local comparison run `node ignore.cjs --audit /path/to/checkout HEAD`. It reports counts only. Against 4,364 tracked application paths, both relative and absolute, the 51 individual rules produced 43,654 positive matches in 445,128 decisions with zero differences. Both filters ignored **every** input when given the entire list. The separate rule checks prevent that broad match from masking discrepancies. This measures jscodeshift's glob semantics only. It does not test Git's own ignore semantics or imply the app runs a codemod across all those files.

## Babel preset Flow

With the Flow and worker controls installed, run `node preset.cjs` and `bun preset.cjs`. In each installation, compare six input modules under nine filename choices and five option sets (270 emitted outputs or diagnostics). The process check substitutes [vbabel-preset-flow](../../packages/vbabel-preset-flow) at the worker's own preset import, checks the preset was requested once, and compares TS, TSX and Flow-authored JS transforms against the original worker. The preset is for the optional transform loader. Astryx can use the parser API without invoking that loader.

[Benchmarks](../../packages/vbabel-preset-flow/bench/results) separate setup, the opt-in filename filter and a full typed module compilation.

## ast-types

Run `npm ci --prefix ast-control --legacy-peer-deps --ignore-scripts`, followed by `node ast.cjs` and `bun ast.cjs`. The separate lock pins ast-types 0.16.1, Recast 0.23.12, jscodeshift 17.3.0, Babel parser 7.29.0 and Astryx CLI 0.1.2.

Each comparison loads Recast and jscodeshift in temporary directories and checks Recast's NodePath identity. Only the ast-types binding changes. Compare builder results, array edits, six TSX prop rewrites, a shadowed variable, an import insertion and the installed toolbar transform. An additional check demonstrates stale bindings after an upstream identifier replacement. [vast-types](../../packages/vast-types) refreshes those bindings automatically.

On Bun the harness runs the installed CLI's 41 codemod test files with both bindings. A temporary module exposes Bun's test API to the Vitest imports. Both runs must pass 491 tests. The package contains no CLI, Recast or jscodeshift sources.

[Benchmarks](../../packages/vast-types/bench/results) measure JSX construction, traversal of a parsed tree and a full TSX parse, edit and print. Installation and setup of the isolated comparison directories happen outside timing.

## Recast

After installing `ast-control` as above, run `node recast.cjs` and `bun recast.cjs`. The Bun check runs the 491 installed Astryx codemod tests with upstream jscodeshift, first on upstream Recast and then on [vrecast](../../packages/vrecast). The second installation excludes Esprima. A temporary test adapter exposes Bun's testing API for Vitest imports.

The harness captures all 345 printed programs and reparses them with the same Babel parser. Compare the resulting trees independently of source locations and formatting. The upstream icon button import migration prints a second semicolon after a client directive. VPM preserves the original, avoiding an extra empty statement. The comparison accounts for just this difference. Separate tests cover line endings, attached comments, aliases, JSX entity escaping and typed names.

## jscodeshift

Using the same installed controls, run `node shift.cjs` and `bun shift.cjs`. Compare Babel, TypeScript and TSX parsing, identifier order, nested filters, rewrites and diagnostics. The installed toolbar transform and Astryx output validator exercise both application parser modes.

The Bun check repeats the [Recast comparison](#recast) with [vjscodeshift](../../packages/vjscodeshift), vrecast and vast-types together. Neither Esprima nor upstream Recast or jscodeshift is installed in the candidate directory. The host provides the Babel parser. Neither the full CLI runner nor a project migration is invoked.
