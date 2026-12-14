# vdepd

Deprecation warnings for libraries. Replaces `depd` 2.0.0, used by Express 5.3.0
for redirect warnings and Router 2.3.0 for non-native thenables. Zero runtime
dependencies; CommonJS, an ESM default import, self-contained TypeScript
declarations, and a browser no-op entry.

```js
const deprecate = require('vdepd')('example-library');
// Also: import depd from 'vdepd'; const deprecate = depd('example-library');

function oldMethod() { deprecate('use newMethod instead'); }
const oldAdd = deprecate.function(function add(a, b) { return a + b; }, 'use sum');
const settings = { legacy: true };
deprecate.property(settings, 'legacy', 'use current instead');
```

## Improvements

- Warning policy and deduplication state live in private closures. Callers cannot
  suppress warnings by changing `_ignored` or reset them by replacing `_warned`.
  The deprecator is frozen and its methods can be detached.
- Function wrapping uses a Proxy instead of generating JavaScript from the
  function's argument count. Calls retain the receiver, arguments, return value
  and thrown error. Classes, native constructors, subclasses, name, length,
  prototype and static properties remain usable. The target is not frozen.
- Data-property writes through a prototype create a property on the receiver;
  upstream changes the value shared by the prototype and its other children.
  Accessor installation uses one definition, so failure cannot leave the
  preliminary data-to-accessor conversion that upstream performs.
- Node's native call-site API avoids changes to global error hooks. On Node, factory and
  wrapper creation capture only the needed frames. Node warning calls start with a
  short capture and expand when the caller is deeper or a new trace is needed.
- Bun and the fallback capture path restore error-hook state in `finally`,
  including when capture fails. Only compact frame data is retained for warning
  output; live V8 call-site objects and their receiver references are not kept.

These changes improve wrapper correctness and diagnostic isolation. They do
not establish an application security fix or an HTTP throughput improvement.

## API and compatibility

`depd(namespace)` requires a nonempty string and returns `deprecate(message?)`.
Warnings occur once per deprecation location and external caller location,
including column numbers. Changing the message at the same location does not
repeat it. By default, a property of a named function is identified as
`FunctionName.key`. Wrapping avoids evaluating custom name getters. On Node,
evaluated code with an unnamed frame includes the calling location when available. Deduplication state is per instance and persists for
that instance's lifetime; it is not a bounded global cache.

`deprecate.function(fn, message?)` returns a wrapper with the original function's
callability and constructability. Direct construction preserves the original
`new.target`; subclass construction preserves the subclass. Static property
writes through the wrapper reach the original target. Like any Proxy, the wrapper
has its own identity and `Function.prototype.toString()` does not return the
target's original source. Static methods using private static fields retain the
usual Proxy receiver limitation; call them with the original class as receiver.

`deprecate.property(object, key, message?)` requires a configurable own property.
Keys are strings, numbers or symbols. Data properties become accessors, retaining
enumerability and writability of the owner value. Existing getters and setters
retain their receiver and are not called during installation. Read-only data and
missing accessors remain restricted. Successful inherited writes create ordinary
writable/enumerable/configurable own data properties; explicit receiver writes
respect existing own data-property flags. Blocked writes through an installed
setter throw, including `Reflect.set()` and non-strict assignment, where an
unwrapped data property can instead return false or silently fail. Freezing an
object after wrapping does not disable the already-installed setter.

`NO_DEPRECATION` and `TRACE_DEPRECATION` accept comma/space-separated namespaces,
case-insensitive exact matches, or `*`. `process.noDeprecation` and
`process.traceDeprecation` also apply. Policy is captured when the deprecator is
created, matching upstream. A listener added with `process.on('deprecation', fn)`
receives an Error with `name: 'DeprecationError'`, `namespace`, `message` and a
lazy writable `stack`, and replaces stderr output even when suppression is on.
Listener exceptions follow the runtime's `process.emit` behavior. Otherwise
stderr uses UTC timestamps and caller locations, or ANSI colors on a TTY;
tracing adds caller frames.

Intentional differences: namespace/property-key object coercion and mutable
underscore internals are unsupported. Warning objects use the standard Error
constructor identity. Exact stack spelling, eval-origin annotations, inferred
receiver type names and colors are not a byte-for-byte compatibility promise.
Stacks use runtime script locations, without source-map reconstruction. Trace
depth follows numeric `Error.stackTraceLimit`, with a minimum of 10 and maximum
of 200; invalid/non-numeric limits use 10. Factory/wrapper locations remain
available even when the application's limit is zero.

On Node 24, native capture works even with a throwing, immutable
`Error.prepareStackTrace`. Bun 1.4 implements its stack API through mutable
Error hooks, so its fallback temporarily changes them and restores them; hooks
must be writable data properties. Bun uses a consistent full capture depth to
avoid truncation seen after alternating short/full capture limits. If Bun's
built-in hook property was deleted, a textual-stack fallback extracts locations. Bun also eagerly runs the current error formatter
when constructing the Error delivered to listeners. These are documented runtime
limitations, not guarantees of hook isolation on Bun.

The browser condition and legacy `browser` metadata select a validating no-op:
warnings do nothing, function wrapping returns the original function, and
property wrapping validates but leaves the descriptor unchanged. That entry
does not import Node modules or require `process`.

## Verification and installation

Both runtimes run all 89 original Node cases against depd and VPM. The test
adapter uses built-in helpers and accounts for Bun's file URL and anonymous
export labels. Only the Bun upstream control lacks the function owner in
property warnings. Node runs 52 additional checks, with two V8-specific
checks skipped on Bun. These cover redirects, reusable wrappers, stack hooks,
the browser entry and the reference file hashes. The original Browserify
suite is retained for reference.

The shared Express/Functions Framework gate runs HTTP checks on each runtime,
including requests for redirect, request-handler, parameter-handler
and error-handler warnings, with repeat-warning suppression. Archive checks
install with npm and Bun, exercise Node/Bun CJS/ESM and TypeScript 7 consumers,
verify all eight shipped files, and test browser-condition resolution plus a
browser bundle without Node globals.

```sh
bun install --frozen-lockfile
node --test packages/vdepd/test/*.test.cjs
bun test packages/vdepd/test
bun run typecheck
node scripts/integration-offline.cjs
bun scripts/integration-offline.cjs
node scripts/express-conformance/archives.cjs
node scripts/check-media-archives.cjs

cd packages/vdepd
bun pm pack --destination /tmp
```

The local tarball is `vdepd-2.0.0.tgz`. The combined HTTP release is pending.

## Measurements

The [benchmark table and raw samples](bench/README.md) cover 13 operations,
including suppressed warnings, repeated calls and first event or stderr output.
The callers use direct warnings. Neither enters this path for ordinary valid
input. See the [verification record](test/verification.json) for the tested files.

## Provenance

MIT licensed. [PROVENANCE.json](PROVENANCE.json) records the upstream release,
verified tarball integrity, commit, and hashes of untouched comparison/reference
files. The upstream license and copyright notice are retained in [LICENSE](LICENSE).
See [the central improvements record](../../IMPROVEMENTS.md) for project-wide context.
