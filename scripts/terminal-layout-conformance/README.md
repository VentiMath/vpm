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

## Wrapping and integration

With the slicing fixture installed, run the following from the workspace root.

```sh
npm --prefix scripts/terminal-layout-conformance/wrap ci --ignore-scripts
node scripts/terminal-layout-conformance/wrap.cjs
bun scripts/terminal-layout-conformance/wrap.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vwrap-ansi scripts/terminal-layout-conformance/wrap.cjs vslice-ansi
```

The reference matrix includes wrap-ansi 11.0.0 and the application's
6.2.0, 7.0.0 and 8.1.0. The unchanged consumers cover Ionic's indentation
and continuation suffixes, CLIUI 6 and 8, both dependency sets of the
@isaacs/cliui 8 factory and Inquirer's screen line breaks.

The archive check installs vwrap-ansi and vslice-ansi as siblings with
their own VPM dependencies. It verifies fresh and locked npm and Bun
installs. For 70 combined table and message cases it substitutes both
packages plus vstring-width and vstrip-ansi at the Ionic formatter's import
boundary. The comparison uses the original formatter with its own dependencies.
This covers terminal output. It does not run a mobile build or change the
application lockfile.

## Release verification

From a checkout with both fixtures installed, use an empty output directory
to reproduce the release checks. The public check needs network access.

```sh
node scripts/pack-app-release.cjs --family vwrap-ansi --ref 190f667eb683a478a23835ba453ee1a10bb0600e --tag vwrap-ansi-11.0.0 --out "$out"
node scripts/check-app-release.cjs "$out"
node scripts/check-app-release.cjs "$out" --published
```

Before publication the Bun check extracts archives with unresolved GitHub
URLs alongside the locally installed leaves. After publication both package
managers resolve all dependencies from the four public pins. The check removes
the initial installation, reinstalls from the lockfile, verifies package bytes
and checks for duplicate dependency instances before exercising callers.

## Inquirer

The pinned controls use the confirmation prompt from the MSW 2.7.5 CLI graph.
The harness connects Inquirer 10.3.2 and confirm 5.1.21 to in-memory streams.
It compares answers, terminal bytes and stream completion for five output
sizes, including an unspecified width, with cancellation and clearing on exit.

```sh
npm --prefix scripts/terminal-layout-conformance/prompts ci --ignore-scripts
node scripts/terminal-layout-conformance/width.cjs
bun scripts/terminal-layout-conformance/width.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcli-width scripts/terminal-layout-conformance/width.cjs
```

The width matrix checks the output and legacy tty size conventions, live
columns, CLI_WIDTH and default widths. The prompt checks count actual calls
through the original Inquirer rendering path.

After installing the prompts fixture, add the current mute-stream control.

```sh
npm --prefix scripts/terminal-layout-conformance/mute ci --ignore-scripts
node scripts/terminal-layout-conformance/mute.cjs
bun scripts/terminal-layout-conformance/mute.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vmute-stream scripts/terminal-layout-conformance/mute.cjs vcli-width
```

The stream matrix compares 1,536 event traces with mute-stream 2.0.0 and
4.0.0. It runs the 80 confirmations with vmute-stream alone and then again
with both VPM packages. The sibling archives share no runtime dependency.

The ANSI checks use the same prompts fixture. They compare all seven
exports with `@inquirer/ansi` 1.0.2 and exercise the real screen manager
with hints, changes in width, cursor repositioning and both cleanup modes.
The confirmation matrix also counts calls to the replacement at runtime.

```sh
node scripts/terminal-layout-conformance/ansi.cjs
bun scripts/terminal-layout-conformance/ansi.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vinquirer-ansi scripts/terminal-layout-conformance/ansi.cjs
```

The Figures checks compare the 18 documented glyphs against
`@inquirer/figures` 1.0.15 for 48 simulated host environments, including
traditional Windows consoles, Windows Terminal, VS Code and the Linux virtual
console. They check the separator constructor and recorded completion marks.
Confirmations run with Figures alone, with all four VPM prompt helpers and
with the four helpers using a simulated legacy Windows glyph choice. The
terminal streams still run on the test host.

```sh
node scripts/terminal-layout-conformance/figures.cjs
bun scripts/terminal-layout-conformance/figures.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vinquirer-figures scripts/terminal-layout-conformance/figures.cjs vinquirer-ansi vcli-width vmute-stream
```

To check the MSW caller itself, point the optional probe at the unpacked
directories for `msw` 2.7.5 and `picocolors` 1.1.1 after installing the prompts
fixture. It calls the original CLI initializer in temporary projects. Twelve
comparisons cover yes, no, and accepting the default at 12 and 80 columns,
with and without color. The probe checks terminal bytes, copied worker
contents and the resulting manifest, including retention of an earlier path.
MSW overrides Inquirer's completion prefix with its own question mark.

```sh
node scripts/terminal-layout-conformance/msw-init.cjs /path/to/msw /path/to/picocolors
bun scripts/terminal-layout-conformance/msw-init.cjs /path/to/msw /path/to/picocolors
```

### Prompt colors

With the prompts fixture installed, compare all 41 styles and every ordered
pair of nested styles, then exercise the unchanged Inquirer theme, separator
and confirm prompt. These checks cover fixed color modes and twelve fresh
process environments. Run the optional MSW probe above to include its actual
initializer and the five VPM runtime helpers.

```sh
node scripts/terminal-layout-conformance/colors.cjs
bun scripts/terminal-layout-conformance/colors.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vyoctocolors-cjs scripts/terminal-layout-conformance/colors.cjs vinquirer-ansi vinquirer-figures vcli-width vmute-stream
```

### Prompt types

Install the workspace with the pinned Bun release, then install the
[Inquirer](#inquirer) fixture and run the two archive checks.

```sh
npm --prefix scripts/terminal-layout-conformance/prompts ci --ignore-scripts --no-audit --no-fund
node scripts/terminal-layout-conformance/prompt-types.cjs npm
node scripts/terminal-layout-conformance/prompt-types.cjs bun
node packages/vinquirer-type/bench/compare.cjs
```

The checks pack the declaration-only workspace and restore it from each
manager's lockfile in a fresh directory. They compile direct consumers and
the unchanged Inquirer core and confirm declarations with TypeScript 7.
The reference resolves `@inquirer/type` 3.0.10. The candidate redirects
only that type import to the packed declaration. The file list must show
the expected implementation. Both use the same VPM Node declarations.

The fixtures cover default and transformed replies, nested themes,
readline, custom prompts, abort signals, legacy cancellation and invalid
inputs. The reference accepts all three [invalid formatters](../../packages/vinquirer-type/test/formatters.mts).
The VPM version rejects them in each configuration. The real theme
builder demonstrates the runtime error for a string passed as a formatter.
The benchmark uses the valid caller fixture alone.

### Prompt engine

With the prompts fixture installed, substitute vinquirer-core underneath
the unchanged confirmation view. Compare all 80 combinations of answers,
terminal widths, themes and cleanup against the original pair. The package
tests also cover simultaneous terminals, interrupted input, stale callbacks,
errors and Backspace editing. The archive gate repeats the comparison after
installing the complete local dependency graph with npm and Bun.

```sh
node --test packages/vinquirer-core/test/*.test.cjs
bun test packages/vinquirer-core/test/*.test.cjs
node scripts/terminal-layout-conformance/core.cjs
bun scripts/terminal-layout-conformance/core.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vinquirer-core scripts/terminal-layout-conformance/core.cjs
```

The prompt benchmarks use a fresh pair of streams for every question, include
input, rendering and shutdown, and exclude human typing time and disk I/O.
They use the setup command's message and colored prefix. Both sides of the
core comparison use the same upstream view.

### MSW confirmation

Run the 80 setup cases with the entire VPM stack and 56 additional
comparisons covering typed prefixes, Tab, both defaults and a custom
answer formatter. The [MSW probe](#inquirer) also uses this stack for the
candidate. It checks the worker and manifest in temporary projects.

```sh
node --test packages/vinquirer-confirm/test/*.test.cjs
bun test packages/vinquirer-confirm/test/*.test.cjs
node scripts/terminal-layout-conformance/confirm.cjs
bun scripts/terminal-layout-conformance/confirm.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vinquirer-confirm scripts/terminal-layout-conformance/confirm.cjs
```

The confirmation benchmark compares both complete implementations. Backspace
on dumb terminals, an interrupted prompt with Return buffered and premature
end of input have separate regression tests. Those tests expect the edited
reply or an explicit rejection.

### Backspace on dumb terminals

With Node 24.22.1 and Bun 1.4.4, @inquirer/confirm 5.1.21 on
@inquirer/core 10.3.2 accepted an edited negative reply when `TERM=dumb`.
The test sends Y, Backspace, N and Return using both common erase bytes
(8 and 127). Readline retained the erase byte, leaving Y at the beginning
of the answer. VPM removes the preceding character when that byte was
inserted literally. With `TERM=xterm-256color`, both implementations declined.

After installing the [prompt controls](#inquirer), repeat with either runtime.

```sh
TERM=dumb node scripts/terminal-layout-conformance/backspace.cjs
TERM=xterm-256color node scripts/terminal-layout-conformance/backspace.cjs
```

## MSW commands

The fixture pins yargs 17.7.2, yargs-parser 21.1.1 and cliui 8.0.1.
Preparation verifies the MSW 2.7.5 tarball against the application's
SHA-512 digest and extracts its CLI registration into the ignored fixture
directory. Run the original registration and yargs command builder with
an initializer that records the arguments and performs no writes.

```sh
npm --prefix scripts/terminal-layout-conformance ci --ignore-scripts
npm --prefix scripts/terminal-layout-conformance/args ci --ignore-scripts
node scripts/terminal-layout-conformance/prepare-command.cjs
node scripts/terminal-layout-conformance/parser.cjs
bun scripts/terminal-layout-conformance/parser.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vyargs-parser scripts/terminal-layout-conformance/parser.cjs
```

The parser comparison covers 300 command invocations, with 597 passes
through discovery and typed parsing. Observe the parsed values, metadata,
help, errors and the initializer arguments. Repeating `--cwd` is checked
separately. The control throws while redefining a normalized property.
VPM returns the last normalized path.

After the same preparation, substitute both VPM packages in yargs. Check
MSW help, worker setup help and the missing-command message at every width
from 8 to 150 columns. Each runtime compares 429 screens and 54 additional
layouts. Reusing a column at six and then 48 columns checks that the earlier
render leaves the caller's object intact.

```sh
node scripts/terminal-layout-conformance/cliui.cjs
bun scripts/terminal-layout-conformance/cliui.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcliui scripts/terminal-layout-conformance/cliui.cjs vyargs-parser
```

The layout benchmark captures row and span calls from the MSW command and
replays them with fresh column objects. The parser benchmark measures
argument decoding. Neither includes process startup or worker installation.

### Command locales

After [preparing the MSW command](#msw-commands), compare the 27 JSON
catalogs supplied by yargs. Check every plain message and each plural entry
at counts zero, one and two. The CLI runs successful setup, missing command,
help and setup help in each catalog, two regional fallbacks and the C locale.

```sh
node scripts/terminal-layout-conformance/locales.cjs
bun scripts/terminal-layout-conformance/locales.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vy18n scripts/terminal-layout-conformance/locales.cjs vcliui vyargs-parser
```

The comparison holds the parser and layout constant when changing the
message provider. It then checks the VPM parser and layout together. With
VPM's cell widths, six Hindi and Thai screens have different spacing before
right-aligned type labels. The test checks the wording, line breaks and
80-cell right edge. Separate assertions cover stale locale state, inherited
message keys and fallback from a dash-separated region.

### Project discovery

After [preparing the MSW command](#msw-commands), install the discovery
controls. The updater's optional browser-target report is outside this test.

```sh
npm --prefix scripts/terminal-layout-conformance/discovery ci --ignore-scripts --legacy-peer-deps
node scripts/terminal-layout-conformance/discovery.cjs
bun scripts/terminal-layout-conformance/discovery.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vescalade scripts/terminal-layout-conformance/discovery.cjs
```

The test uses temporary projects with different versions in the outer and
inner manifests. Twelve yargs invocations check the chosen manifest and CLI
result. Twenty-seven Browserslist probes exercise Bun, npm, pnpm, Yarn,
mixed lockfiles and missing lockfiles. The original selector runs with
process execution intercepted before any lookup can launch a package
manager. File writes by the updater fail the check. A further 72 comparisons
verify sync and async visits and resolved return values.

The benchmark uses real directories created separately in each worker.
Setup and cleanup are outside timing. Each measured call reads the directory
again, so filesystem and operating-system caches affect these results.

## MSW command

Install the `args` fixture with `npm ci --prefix scripts/terminal-layout-conformance/args --ignore-scripts`
and run `node scripts/terminal-layout-conformance/prepare-command.cjs` from the root.
Run `messages.cjs` with Node to verify the selected locale data and license
against the locked yargs package. Use `--write` only to regenerate the data.

Run `yargs.cjs` with Node and Bun. The MSW 2.7.5 registration runs unchanged
with each command factory. The initializer records arguments instead of
installing a worker. Checks cover argument order, directory normalization,
usage errors, examples, translations and widths from 8 through 150. A separate
case captures the repeated `--cwd` failure with the upstream parser.
