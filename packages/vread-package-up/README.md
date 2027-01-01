# vread-package-up

Find and read the nearest `package.json`, with no external dependencies.
Provides async and sync readers, explicit search boundaries, UTF-8 validation,
and self-contained TypeScript declarations. Supports Node.js 24+ and Bun,
CommonJS and native ES module named imports.

```js
import { readPackageUp, readPackageUpSync } from 'vread-package-up'
// Also: const { readPackageUp, readPackageUpSync } = require('vread-package-up')

const result = await readPackageUp({ cwd: process.cwd(), normalize: false })
if (result) {
  console.log(result.path)             // absolute path to package.json
  console.log(result.packageJson.type) // metadata exactly as parsed
}
```

## Scope and normalization

The comparison baseline is **read-package-up 11.0.0**. Functions Framework 5.0.2
calls it with `normalize: false` to choose CommonJS or ES module loading.
VPM preserves that raw-reading use case and requires the same explicit opt-out.

**npm metadata normalization is unsupported.** Upstream normalizes metadata by
default; VPM always returns the object parsed from the file. It preserves fields
such as `version`, `repository` and `bin` without rewriting them, and does not add
inferred fields. Every call must pass `normalize: false`; omitting it or passing
`true` throws instead of silently returning unnormalized data to a caller written
for upstream's default. Consumers relying on upstream's normalized result need a
separate normalization step before switching. The normalized-result types are
not exported.

Upstream declares three direct dependencies and the pinned consumer fixture
installs 20 distinct transitive packages below it, including declaration-only
packages. The baseline imports normalization and rich JSON diagnostics even
when normalization is disabled. VPM replaces that branch with built-in modules;
other application dependencies may still need those upstream packages.

## API

`readPackageUp(options)` returns a promise for `{ packageJson, path }`, or
`undefined` when no manifest is found. `readPackageUpSync(options)` returns the
same result synchronously. Errors reject the async promise or throw from the
sync function. Options must include an own `normalize: false`; inherited option fields are
ignored, and recognized own fields are read once before filesystem work.

| Option | Contract |
| --- | --- |
| `cwd` | Starting directory as a path string or real `file:` URL. Defaults to `process.cwd()`; relative strings resolve against that captured directory. |
| `stopAt` | Inclusive boundary, which must be the starting directory or an ancestor. Defaults to the filesystem root; relative strings resolve against the starting directory. |
| `normalize` | Required, and only `false` is accepted. Metadata is always raw. |
| `type` | Only `'file'` or omission is accepted. |

The search checks the starting directory, then its parents. Invalid boundaries
are rejected before I/O. Missing directories and file-shaped starting paths keep
lexical parent-search behavior. Directories are skipped. Other nonregular files
are skipped when their type can be inspected; an OS error opening a special file
still propagates from the async reader. Symlink targets are followed, with the
searched path retained in the result. Broken links count as absent; symlink loops are errors.
Paths are not canonicalized with `realpath`. **The boundary is lexical and is not
a security sandbox:** symlinks can lead outside it.

Each call reads the filesystem anew and returns an independent parsed object.
There is no manifest or search-result cache to invalidate. A malformed nearest
manifest is an error; it never causes fallback to a higher manifest. Concurrent
replacement of a path after opening does not redirect the read to another file.
Concurrent writes to the already-open file are not an atomic snapshot.

## Validation and errors

- Only a top-level JSON object is accepted. Arrays, null and scalars are rejected.
  Individual package fields are not schema-validated or normalized. JSON parsing
  retains its normal JavaScript numeric semantics.
- A leading UTF-8 BOM is accepted. Invalid UTF-8 is rejected instead of being
  silently replaced with replacement characters.
- Opened descriptors are checked for regular-file type before reading, then
  closed on success and failure. Nonblocking opens avoid waiting for a FIFO
  writer on systems supporting that flag. Permission errors, descriptor limits,
  I/O failures and close failures propagate rather than appearing as “not found.”
  If reading and closing both fail, the read error takes precedence.
- `PackageJsonError` extends `SyntaxError`, with
  `code: 'ERR_INVALID_PACKAGE_JSON'`, an absolute `path`, and optional `position`.
  The position is a runtime-supplied character offset after BOM removal.
  Diagnostics identify the path and reason without including manifest contents,
  code frames or an original error containing source text.

For manifests of at least 4 KiB on Bun, a fatal UTF-8 decoder combines validation
and conversion into one pass. Async reads queue the descriptor close before
parsing these larger buffers, then wait for cleanup before settling. Read/close
errors retain their precedence over parse errors. Smaller reads and the Node
filesystem/decoding path retain their existing behavior; all I/O remains async
in the async reader, and no filesystem or result cache is introduced.

TypeScript exports `Options`, `ReadResult`, `PackageJson`, `JsonValue` and
`FileURL`. Package fields have JSON value types and need narrowing before use;
reading a file does not establish that its `name` or `version` is a string.
`FileURL` is a structural declaration that accepts real URL instances without
requiring ambient Node or DOM types; the runtime still requires an actual URL.

## Verification

```sh
node --test packages/vread-package-up/test/*.test.cjs
bun test packages/vread-package-up/test
npm run typecheck
npm --prefix scripts/consumers ci --ignore-scripts
node scripts/integration.cjs
bun scripts/integration.cjs
node scripts/check-media-archives.cjs
```

There are **53 package tests**, including the two original upstream tests with
unchanged assertions. Module loading, AVA registration, fixture setup and the
required `normalize: false` are adapted to an isolated built-in test runner. Those two tests verify lookup;
they do not establish metadata-normalization compatibility. Additional tests
cover error propagation and descriptor cleanup, boundaries (including Windows
path semantics), symlinks, FIFOs, path replacement, changing files, malformed
manifests, invalid UTF-8, concurrent large reads, module imports and provenance. Additional cleanup tests hold the close callback
open to verify that success and parse failures remain pending until cleanup
finishes, and that close errors take precedence. Strict-decoding tests cover
overlong sequences, lone continuation bytes, truncated sequences, surrogate
encodings, out-of-range code points and recovery after a failed decode.

The shared integration gate compares 122 raw-reader results against the pinned
upstream installation. It also loads CommonJS, ESM and nested-package handlers
through `vfunctions-framework`'s actual loader and serves each handler over HTTP.
The VPM framework imports this reader directly; the previous dynamic-import
adapter is no longer needed. Installed upstream comparison files stay unchanged.
[Current shared verification](../../IMPROVEMENTS.md#current-verification) and
[integration coverage](../../IMPROVEMENTS.md#the-integration-gate) are tracked
centrally. These fixtures do not deploy VPM into an application.

## Installation and provenance

Available from the workspace or as a package archive. Run
`bun pm pack --ignore-scripts` in this directory and install
`vread-package-up-11.0.0.tgz` with npm or Bun. The archive contains six files:
source, declarations, package metadata, README, license and provenance.
Tests, original-source fixtures and benchmarks stay in the repository.
Registry publication and automatic substitution are future work.

[PROVENANCE.json](PROVENANCE.json) records the verified upstream archive integrity,
revision and fixture hashes. [LICENSE](LICENSE) retains the upstream MIT notice.

## Benchmarks

The loader workload searches from a compiled handler directory with `normalize: false`. The tests replace a manifest between reads to check for stale module types. Synchronous I/O scheduling failures also close the open descriptor.

See [isolated Node and Bun results](bench/isolated/README.md) for the current implementation and commands. The [older comparison](bench/results) used a different harness. These timings measure one operation in a warm process.
