# Android device tooling comparisons

Install the test controls with
`npm ci --prefix scripts/native-run-conformance --ignore-scripts`.
The fixture runs the native-run 2.0.3 callers with the selected module
and synthetic I/O. It needs no running emulator or connected device.

## Emulator settings

Run `scripts/native-run-conformance/ini.cjs` with Node and Bun. Compare
54 settings objects in four formats with ini 4.1.3 and 7.0.0. Then
exercise the native-run index and configuration readers, discovery
filters and INI writer with eight virtual devices and two invalid
records. Three path cases document where a control loses characters
and check that both controls read the corrected output.

For fresh and frozen installs run
`node scripts/testing-library-conformance/leaf-archives.cjs vini scripts/native-run-conformance/ini.cjs`.
The benchmark times the codec against 4.1.3 on a four-field index and
a synthetic 139-field configuration. It excludes filesystem access.

## Emulator and ADB output

Run `scripts/native-run-conformance/lines.cjs` with Node and Bun.
Compare every two-part byte split of the sample transcripts against
split2 4.2.0, including UTF-8, CRLF, blank lines and unterminated errors.
Check the optional length policy separately where the control changes
behavior with the write boundary.

The native-run 2.0.3 ADB installer and emulator launcher consume paired
synthetic process streams. Compare the result and the exact error code
and message for seven installation failures and three startup failures
on each emulator channel at three write sizes. A successful installation
response brings the total to 40 outcomes. The harness replaces process
creation and SDK lookup. It never launches an emulator or installs an APK.

For fresh and frozen installs run
`node scripts/testing-library-conformance/leaf-archives.cjs vsplit2 scripts/native-run-conformance/lines.cjs`.
Measurements include stream creation through the final readable end
event. The process, SDK and terminal are outside the timed region.

## Android stream transforms

Install the base fixture above and run
`npm ci --prefix scripts/native-run-conformance/transforms --ignore-scripts`.
Run `scripts/native-run-conformance/transforms/compare.cjs` with Node and Bun.
Compare callbacks, encoding, output and finalization with through2 4.0.2
and 5.0.15. The latter needs its default export when called from CommonJS.

For 48 native-run scenarios, compare each of three configurations against
the installed split2 and through2 pair. These use the current through2
default export, vthrough2 with split2 and vthrough2 with vsplit2. Include
the emulator console's device name lookup with an in-memory duplex,
synthetic settings and no file or network access. The other scenarios
exercise the process handlers from the split2 checks.

For fresh and frozen installs run
`node scripts/testing-library-conformance/leaf-archives.cjs vthrough2 scripts/native-run-conformance/transforms/compare.cjs`.
The benchmark uses the installed 4.0.2 control. It times creation, line
writes, byte conversion and writable completion, excluding line splitting
and external processes.

## iOS binary property lists

Install the base fixture and run
`npm ci --prefix scripts/native-run-conformance/binary --ignore-scripts`.
Run `scripts/native-run-conformance/binary/compare.cjs` with Node and Bun.
Python 3's plistlib independently encodes synthetic data in memory.
No device, local pairing data or Apple services are used.

Compare 133 inputs with bplist-parser 0.3.2 and 0.9.0, including large
object tables, UID values, UTF-16 text and binary data. Feed both
native-run protocol readers back-to-back messages at three chunk sizes.
For 33 synthetic pair records also check the client's unwrapped result.
A separate wide-integer input checks truncation in the installed parser
and a logging failure in the current parser when native-run calls
JSON.stringify. Verify both protocols deliver exact integers in VPM.

For fresh and frozen installs run
`node scripts/testing-library-conformance/leaf-archives.cjs vbplist-parser scripts/native-run-conformance/binary/compare.cjs`.
The benchmark compares buffer decoding to the installed 0.3.2 release.
Encoding, protocol framing, JSON and device I/O are outside the timed region.

## ZIP filename checksums

Install the base fixture above and run
`npm ci --prefix scripts/native-run-conformance/checksum --ignore-scripts`.
Run `scripts/native-run-conformance/checksum/compare.cjs` under both runtimes.
Compare unsigned, signed and four-byte results with buffer-crc32 0.2.13
and 1.0.0, including five seed cases and continuation at every byte cut.

Python 3 generates stored and deflated ZIPs in a temporary directory.
Its standard library writes the Unicode path fields and checksums. The
fixture binds each implementation into yauzl 2.10.0. The native-run APK
reader parses a binary Android manifest and returns the expected app
and activity. The IPA extractor checks a Unicode app directory, files
and their contents. Stale checksums and unknown versions must leave the
original names intact. All archives contain synthetic data.

For fresh and frozen installs run
`node scripts/testing-library-conformance/leaf-archives.cjs vbuffer-crc32 scripts/native-run-conformance/checksum/compare.cjs`.
The benchmark compares checksum operations with the installed 0.2.13.
The first two cases mirror yauzl's original filename buffers. The last
measures the extra UTF-8 conversion and four-byte output.

## Archive file queue

Run `scripts/native-run-conformance/queue/compare.cjs` with Node and Bun
after installing the base fixture. It runs the five tests distributed
with pend 1.2.0, compares 256 callback schedules at four concurrency
settings and records how a thrown task affects the next operation.
The fd-slicer fixture issues 128 overlapping positional read requests
on a temporary file, with one injected failure. It checks submission
order, returned bytes, completion order and peak concurrency.

Run the stored and compressed APK and IPA checks with the original
dependencies, vpend alone, and vpend plus vbuffer-crc32. The last
configuration uses the sibling workspace checksum implementation. The
published surface of vpend requires no other package.

For fresh and frozen installs run
`node scripts/testing-library-conformance/leaf-archives.cjs vpend scripts/native-run-conformance/queue/compare.cjs`.
Benchmarks measure scheduling only. They drive completions directly to
exclude disk latency. The cancellation case models queued fd-slicer
reads that complete immediately after stream destruction.

## Range reads

With the base fixture installed, run
`scripts/native-run-conformance/ranges/compare.cjs` under Node and Bun.
Compare positional reads and streams on 256 file and memory ranges with
fd-slicer 1.1.0. Test the upstream empty-range and short-read differences
separately. Run the APK and IPA checks with the installed reader, with
vfd-slicer, and with both vfd-slicer and vbuffer-crc32.

For fresh and frozen installs run
`node scripts/testing-library-conformance/leaf-archives.cjs vfd-slicer scripts/native-run-conformance/ranges/compare.cjs`.
The benchmark covers a central directory header in memory and on disk,
and a 128 KiB file stream with identical high water marks. File creation
and opening are outside the timed region.

## ZIP entry streams

Install the base fixture and run
`npm ci --prefix scripts/native-run-conformance/zip --ignore-scripts`.
Run `scripts/native-run-conformance/zip/compare.cjs` with Node and Bun.
Python 3 creates ZIP fixtures with data descriptors, a maximum-length
comment, 1,536 entries and single-volume ZIP64 records. Compare both
memory and file readers with yauzl 2.10.0 and 3.4.0. Independently
alter the central checksum for one fixture and require VPM to reject
the full decoded stream. Then exercise the complete native-run APK
manifest and IPA extraction paths with all three readers.

For fresh and frozen installs run
`node scripts/testing-library-conformance/leaf-archives.cjs vyauzl scripts/native-run-conformance/zip/compare.cjs`.
The benchmark measures callback-style lazy enumeration, an early-stop
manifest lookup on disk and a deflated item in memory against 2.10.0.
File lookup includes opening and closing the archive. Fixture creation
is excluded. The payload benchmarks include VPM checksum verification.

## Mobile filesystems

Use the base native-run fixture and install Capacitor 8.2.0 with
`npm ci --prefix scripts/env-paths-conformance --ignore-scripts`.
Run `scripts/native-run-conformance/fs/compare.cjs` under Node and Bun.
Temporary SDK and AVD trees, executable search paths and IPA archives
exercise the installed mobile tools with either @ionic/utils-fs 3.1.7
or vionic-utils-fs. Check 81 filesystem cases and separately demonstrate
the trailing separator difference in SDK pruning.

Run `node scripts/testing-library-conformance/leaf-archives.cjs vionic-utils-fs scripts/native-run-conformance/fs/compare.cjs`
for fresh and frozen npm and Bun installs. The benchmark measures a
12-platform SDK walk, a four-path executable probe and a UTF-8 settings
read. Fixture creation is outside timing.

## Mobile terminal output

Use the same two fixtures as [mobile filesystems](#mobile-filesystems).
Run `scripts/native-run-conformance/terminal/compare.cjs` under Node and
Bun. The fixture compares 446 layout, path and control sequence cases
with @ionic/utils-terminal 2.3.5 and 37 observations from native-run,
Capacitor and Ionic CLI output. It substitutes device enumeration and
captures writes. It exercises the real list, web directory, interactivity,
tagged logging and progress code without a connected phone. Two separate
checks document a modern emoji width and a home-prefix path correction.

Run `node scripts/testing-library-conformance/leaf-archives.cjs vionic-utils-terminal scripts/native-run-conformance/terminal/compare.cjs`
for fresh and frozen installs. Benchmarks cover a 12-row device list, a
wrapped build warning and a web asset path. They exclude CLI startup
and device discovery.

## Executable lookup order

Install the Capacitor fixture with
`npm ci --prefix scripts/env-paths-conformance --ignore-scripts`.
Run `scripts/native-run-conformance/array/compare.cjs` on Node and Bun.
It checks 1,848 array operations against @ionic/utils-array 2.1.6 and
separately checks sparse inputs and 33 end-index replacements. Ionic
subprocess 3.0.1 and Capacitor 8.2.0 look up test executables and check
CocoaPods availability using temporary directories. No tool is launched.
A simulated Windows case exercises extension order with late matches.
Use the environment for PATHEXT here. The 3.0.1 caller forwards only PATH
from its options to its inner lookup.

Run `node scripts/testing-library-conformance/leaf-archives.cjs vionic-utils-array scripts/native-run-conformance/array/compare.cjs`
for fresh and frozen installs. Timings use asynchronous predicates on 24
in-memory candidates to isolate ordering and scheduling. Disk access,
process startup and compilation are excluded.

## Process output capture

Use the same Capacitor fixture as [executable lookup](#executable-lookup-order).
Run `scripts/native-run-conformance/stream/compare.cjs` under Node and Bun.
Compare 3,072 write and consume operations against @ionic/utils-stream
3.1.7, then test an oversized read separately. Eight cases go through
Ionic subprocess 3.0.1 or Capacitor 8.2.0. Short local child programs
exercise exit codes, UTF-8 output and a 128 KiB response. Paired streams
with deterministic ordering exercise mixed output without an OS scheduling
race. Neither test requires a connected device.

Run `node scripts/testing-library-conformance/leaf-archives.cjs vionic-utils-stream scripts/native-run-conformance/stream/compare.cjs`
for fresh and frozen installs. The capture benchmarks write the same bytes
to individual and combined sinks, await completion and decode the selected
output. The partial-read benchmark drains a single buffer in 1 KiB pieces.
They exclude subprocess startup and OS pipe latency.

## Environment keys

`object/compare.cjs` runs the pinned Ionic process environment builder with
Windows mode enabled. It compares 6,400 mixed-case key operations across
64 merges, then checks prototype-like names separately. All values are synthetic.

```sh
npm ci --prefix scripts/env-paths-conformance --ignore-scripts
node scripts/native-run-conformance/object/compare.cjs
bun scripts/native-run-conformance/object/compare.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vionic-utils-object scripts/native-run-conformance/object/compare.cjs
```

## Process environments

`process/compare.cjs` compares 1,024 generated environments and search
paths against Ionic 2.1.12. It runs the original 3.0.1 subprocess lookup
with both POSIX and Windows path semantics, simulated file checks, a
fixture home directory and a fixed PATHEXT. Capacitor 8.2.0 then launches
a real child using the current runtime and a synthetic environment.
The Windows CI job also exercises the package with native Node.

```sh
npm ci --prefix scripts/env-paths-conformance --ignore-scripts
node scripts/native-run-conformance/process/compare.cjs
bun scripts/native-run-conformance/process/compare.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vionic-utils-process scripts/native-run-conformance/process/compare.cjs
```

## Mobile commands

`subprocess/compare.cjs` compares 512 PATH expansions, Windows executable
selection, build output and failure behavior against Ionic 3.0.1. The
Capacitor 8.2.0 command wrapper runs local runtime fixtures. The IPC caller
uses a recording child and virtual log file. No devices or telemetry are
required. Explicit PATHEXT and caller option mutation are checked separately.

```sh
npm ci --prefix scripts/env-paths-conformance --ignore-scripts
node scripts/native-run-conformance/subprocess/compare.cjs
bun scripts/native-run-conformance/subprocess/compare.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vionic-utils-subprocess scripts/native-run-conformance/subprocess/compare.cjs
```

## Mobile CLI output

The logger comparison runs the pinned Capacitor 8.2.0 log module and
runTask with Ionic output 2.2.8 and VPM. It compares 45 log calls per
configuration, raw prompt text, direct writes, success and failure in
interactive and plain modes, with and without --json. The test verifies
stream selection before redirecting writes to memory. Only elapsed time
is normalized. Prompt input is simulated.

```sh
npm ci --prefix scripts/env-paths-conformance --ignore-scripts
node scripts/native-run-conformance/logger/compare.cjs
bun scripts/native-run-conformance/logger/compare.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vionic-cli-framework-output scripts/native-run-conformance/logger/compare.cjs
```

## Capacitor prompts

Compare text, confirmation and selection with `prompts` 2.4.2 using actual
key sequences over local streams. The Capacitor 8.2.0 platform, target
and log callers keep their question objects. An isolated cancellation hook
prevents a failed test from exiting the process. A separate regression
checks that deleting an emoji cannot leave an unpaired surrogate.

```sh
npm ci --prefix scripts/env-paths-conformance --ignore-scripts
node scripts/native-run-conformance/prompts/compare.cjs
bun scripts/native-run-conformance/prompts/compare.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vprompts scripts/native-run-conformance/prompts/compare.cjs
```

## Desktop launchers

`open/compare.cjs` exercises the Capacitor 8.2.0 iOS and Android open
functions against open 8.4.2 and VPM with recorded process creation.
It checks project versus workspace selection, the configured Studio path
on three platforms, a default browser URL and a simulated missing program.
The upstream control reports launch success in the last case. VPM routes
the error to the existing Capacitor error handler. The unit suite also
executes a local runtime fixture with a path containing spaces and
punctuation. No IDE or browser is launched.

```sh
npm ci --prefix scripts/env-paths-conformance --ignore-scripts
node scripts/native-run-conformance/open/compare.cjs
bun scripts/native-run-conformance/open/compare.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vopen scripts/native-run-conformance/open/compare.cjs
```

## Capacitor templates

Run `node scripts/native-run-conformance/tar/compare.cjs` and repeat with Bun.
The pinned Capacitor 8.2.0 template and Swift package helpers extract the
five bundled project and plugin archives with tar 7.5.23 and [vtar](../../packages/vtar).
Compare all 93 paths, file bytes and modes after both the first extraction
and an overwrite. The Swift check also compares the two moved outputs.
The optional VTAR_REFERENCE variable selects an absolute reference module
path for a second comparison, such as tar 7.5.11.

## Native device commands

Run `node scripts/native-run-conformance/native-run/compare.cjs` and repeat
with Bun. Compare [vnative-run](../../packages/vnative-run) with native-run
2.0.3 across 16 inventories, including empty results, connected phones,
Android profiles and iOS simulators. Run Capacitor 8.2.0's target discovery
and Android and iOS run functions with a redirected executable lookup,
recording build and device boundaries. A separate process invokes the
packaged CLI with a temporary Android SDK stub.

The benchmark uses upstream target enumeration, ADB parsing, INI loading,
simulator parsing and JSON formatting with synthetic input. The two platforms
use different physical iOS device transports, so the timed iOS case has
simulators only. The timing includes each implementation's own JSON spacing.

## Mobile sync

Run the capacitor-cli/compare.cjs script here under Node and Bun. It runs
Capacitor CLI 8.2.0 and [vcapacitor-cli](../../packages/vcapacitor-cli)
on separate temporary projects. Compare two builds on each platform,
including binary assets, the native configuration and plugin registrations.
Check the Gradle and SwiftPM references and the intentional retention of
local Swift products and classes. No signing, native compilation or device
access is involved.

The benchmark measures repeated sync of 18 assets on disk. The upstream
worker loads the CLI configuration once. VPM reads its JSON configuration
on each call. Both exclude command startup, the web build and any subsequent
application repair steps. Their native metadata work differs as described above.
