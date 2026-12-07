# vdebug

Namespace-based debug logging for Node.js 24+, Bun, and modern browsers. A
counterpart to `debug` 4.4.3 with compiled namespace filters, monotonic elapsed
timing, and bundled TypeScript declarations. Its only external runtime dependency
is VPM's [`vms`](../vms).

## Use

```js
const debug = require('vdebug');
const log = debug('app:http');

debug.enable('app:*,-app:secret');
log('listening on port %d', 3000);
log.extend('request')('received %s', '/items');
```

ES modules can use `import debug from 'vdebug'`. Node and Bun also read `DEBUG`
at initialization. Browser bundlers select the browser entry through the
`browser` condition or field; `vdebug/browser` explicitly selects it.

## API

- `debug(namespace)` creates a logger. Its namespace must be a string.
- `debug.enable(patterns)` replaces the current filters; comma or whitespace
  separates patterns, `*` matches any substring, and a leading `-` excludes a
  pattern. Exclusions win. Other punctuation is literal. No argument clears them.
- `debug.disable()` clears filters and returns the previous normalized pattern
  string, suitable for restoring with `enable()`.
- `debug.enabled(namespace)` checks a name without creating a logger.
- `log.enabled` reads the cached result. Assign `true` or `false` to override it,
  or `null` to resume namespace filtering.
- `log.extend(suffix, delimiter = ':')` creates a child and inherits a custom sink.
- Assign `log.log` for one logger, or `debug.log` for the factory, to replace its
  output function. Hooks receive the same formatted argument conventions as
  upstream and run with the logger as `this`.
- Add a one-letter handler to `debug.formatters` for custom `%` formatting. Node
  retains `%o` / `%O` inspection and its standard formatting; browsers retain `%j`.
- `debug.humanize` is `vms`. `debug.debug` and `debug.default` are factory aliases.
- `log.namespace`, `useColors`, `color`, and Node's `inspectOpts` remain available.
  Changing `namespace` refreshes enablement; its initially chosen color stays put.

`log.diff` is the rounded elapsed milliseconds between emitted messages from that
logger, measured by `performance.now()`. The first difference is zero. `log.curr`
and `log.prev` remain wall-clock millisecond timestamps. Disabled calls do not
coerce arguments, run formatters, read clocks, or write output.

The upstream `destroy()` compatibility stub is retained and does not disable a
logger. Use `enabled = false` or namespace configuration for that purpose.

## Node and browser behavior

Node writes through `util.formatWithOptions()` to stderr. `DEBUG_COLORS`,
`DEBUG_HIDE_DATE`, `DEBUG_DEPTH`, and other upstream `DEBUG_*` inspection options
remain supported. Colors default to the stderr TTY status. Basic ANSI colors are
always available; the extended palette is selected when
`process.stderr.hasColors(256)` reports support. Non-TTY streams without that
method use the basic palette when colors are explicitly enabled.

There is no optional `supports-color` lookup. That package detects terminal color
capabilities; upstream tries loading it even though it is not a declared runtime
dependency. Removing the lookup makes palette selection independent of incidental
packages elsewhere in the installation. Capability detection may choose different
colors from upstream; it does not change which namespaces are enabled.

The browser adapter retains console/CSS formatting, localStorage persistence
under `debug`, and tolerance of unavailable storage. It requires the modern
`performance.now()` API. Browser behavior is tested with controlled console, storage and browser globals,
plus 19 paired Chrome console vectors and real storage/filter/extension checks.
Color capability is exposed as a boolean (upstream can return a truthy regex match).
This does not establish visual acceptance across all browsers.

## Improvements and intentional differences

- Wildcard filters are compiled into literal chunks on `enable()`, reducing work
  during matching and avoiding repeated character-by-character prefix backtracking.
- `names`, `skips`, and `namespaces` are readonly snapshots. Update filters through
  `enable()`; direct mutation can no longer leave cached loggers out of sync.
- Elapsed durations do not jump backwards when the wall clock changes.
- Logger namespace changes refresh cached enablement.
- Invalid namespace/configuration types, non-string extension arguments, and
  enabled overrides other than boolean/null receive explicit `TypeError`s.
- Native terminal detection replaces the optional `supports-color` peer probe.
- Type declarations require no separate Node.js or debug types package.

Private `debug/src/*` import paths are not supported. Public logging, wildcard,
formatting, sink, and extension APIs remain recognizable. Filter compilation
allocates work at configuration time; no memory reduction is claimed.

## Validation and performance

Tests compare wildcard results with unchanged `debug` 4.4.3 across exhaustive
short patterns and 2,000 generated Unicode/punctuation configurations, plus 4,096 formatter
sequences. Twenty focused tests pass on Node and Bun. All 16 upstream cases pass
with one explicit adaptation: non-string `enable()` input throws under the
existing VPM contract. See the [conformance record](../../scripts/debug-conformance/README.md). They also
cover cache invalidation, immutable snapshots, overrides, custom formatters,
clock changes, Node output, color capabilities, and browser storage/console paths.
The repository's [integration gate](../../scripts/integration.cjs) aliases this
package into ventimath's pinned Cloud Functions upgrade target (Functions Framework 5.0.2,
firebase-functions 7.4.0, Express 5.3.0, send 1.2.1, serve-static 2.2.1) and runs
real HTTP checks on Node and Bun in CI. It enables `DEBUG` for Express, router, `send`,
`body-parser`, and `finalhandler` and checks that each namespace's output arrives
through this package. Upstream fixtures are excluded from package archives.

From the repository root:

```sh
node packages/vdebug/bench/process.cjs
bun packages/vdebug/bench/process.cjs
```

The independent runtime is measured in isolated processes with alternating orders,
controls and source hashes. Matching and enabled calls without I/O take less time
in the recorded cases; filter compilation still makes configuration slower.
See the [benchmark record](bench/README.md) for both gains and overhead.
Historical measurements are kept [separately](bench/HISTORY.md).

## Install from this repository

Create archives in both `packages/vms` and `packages/vdebug` with `bun pm pack`.
In the consuming project's `package.json`:

```json
{
  "dependencies": {
    "vdebug": "file:/absolute/path/to/vpm/packages/vdebug/vdebug-4.4.3.tgz"
  },
  "overrides": {
    "vms": "file:/absolute/path/to/vpm/packages/vms/vms-2.1.3.tgz"
  }
}
```

Run `bun install`. Packing converts the workspace dependency to the matching
`vms` version; the override supplies its local archive. These packages have not
been published by VPM to a registry.

## Origin and license

Independently implemented for the contract of [`debug` 4.4.3](https://github.com/debug-js/debug/tree/6b2c5fbdb7d414483d9e306ef234acb4cd7ea67c),
by TJ Holowaychuk and Josh Junon. The logger state, formatter dispatcher and
adapters are independently implemented; the previously VPM-authored wildcard
compiler remains. Palette values are compatibility data. Original source fixtures
are verified against that commit and used only as test controls. See
[PROVENANCE.json](PROVENANCE.json). MIT licensed; notices are preserved in [LICENSE](LICENSE), including
separate notices for the test-only upstream `ms` fixture.
