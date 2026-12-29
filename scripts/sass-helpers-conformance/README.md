# Sass helper comparisons

Run `npm ci --ignore-scripts` in this directory. The pinned Sass
Embedded compiler is 2.3.0. Run each comparison with Node 24
and Bun. The fixtures load isolated copies of the unchanged consumers and
verify the package resolution paths before executing them.

## Diagnostic color

`colors.cjs` checks 6,720 combinations against supports-color 8.1.1,
including terminal capabilities, redirected output, CI settings, explicit
CLI requests and environment overrides. It isolates forced settings between
groups. A separate sequence records the difference when a force is removed.
Checks against the real compiler request builders cover both defaults and
explicitly enabled or disabled color.

The [color measurements](../../packages/vsupports-color/bench/results)
time explicit stream probes. Sass normally reads a snapshot once, so the
probe timings say little about compilation time.

## Synchronous compiler messages

`ports.cjs` compares 1,024 frames with sync-message-port 1.2.0. An unchanged
sync-child-process worker echoes binary stdin, writes to stderr and exits
with a nonzero status. Sass Embedded then compiles 132 stylesheets through
a single synchronous compiler, receives a syntax error and succeeds again.
A separate asynchronous compile checks the same CSS. The test driver has a
process timeout so a failed worker cannot hang the job.

The [port measurements](../../packages/vsync-message-port/bench/results)
separate local polling, a queued control event and a real worker round trip
transferring a 4 KiB buffer in both directions. The worker starts before
the timed blocks. No Sass compilation time is included.

Use sync-child-process 1.1.1 with Sass Embedded 2.3.0. In an isolated Bun
1.4.4 application install, repeated synchronous compiles stalled with 1.0.2
using either port implementation. Version 1.1.1 respects byte offsets and
lengths on child output. Updating that one lock entry allowed the same
48 compiles to complete. This is a caller requirement for the tested Bun
configuration.

## Application upgrade check

In a separate application checkout, a clean frozen install with Sass Embedded
2.3.0 and sync-child-process 1.1.1 passed typechecking and the production
build. All 44 emitted CSS paths and SHA-256 hashes matched the old build.
Seven of the 16 editor stylesheets changed their unbundled compiler output.
A Chrome comparison of 81 example elements in light and dark themes at
390 and 1,200 pixels found no computed-style differences.

With the compiler fixed at 2.3.0, substituting both VPM helpers produced
identical CSS for all 16 editor stylesheets in synchronous and asynchronous
runs on Node and Bun. Reusing a synchronous compiler for three passes also
succeeded in all four runtime and implementation combinations. These are
application observations. The public fixtures above use smaller examples.

## Interactive child process

Run `node scripts/sass-helpers-conformance/child.cjs` and the same command
with Bun after installing these fixtures. Each run compares Sass Embedded
2.3.0 with sync-child-process 1.1.1 and the same compiler with
[vsync-child-process](../../packages/vsync-child-process). A persistent
compiler processes 144 successful requests, a syntax error followed by
recovery and a large UTF-8 response. The checks also start a fresh compiler
and compare the caller's buffer length after a write.

The [measurements](../../packages/vsync-child-process/bench/results)
use a fresh buffer on both sides for every binary round trip because
the upstream writer detaches its input. The warm stylesheet case keeps
one compiler alive per implementation and excludes launch and shutdown.

An application replay compared all 16 editor stylesheets on Node 24 and
Bun 1.4.4. Three passes through the same compiler produced identical CSS
with the original stack and with VPM child processes, message ports,
diagnostic color detection and varints. The public checks use synthetic
stylesheets and require no application checkout.

## Values

Run `node scripts/sass-helpers-conformance/values.cjs` and the same command with Bun.
An isolated copy of Sass Embedded resolves [vimmutable](../../packages/vimmutable)
instead of Immutable.js 5.2.1. The comparison exercises 5,120 seeded collection
operations, 36 value groups and real sync and async callbacks with unit conversion,
nested lists, map keys and keyword arguments.

The editor's 16 stylesheets use the native Sass compiler. An application trace
observed four JavaScript hash calls during initialization and no extra collection
calls during ordinary compilation. The [benchmarks](../../packages/vimmutable/bench/results)
exercise those calls and synthetic callback work. They do not time a site build.

In an isolated application check, substituting vimmutable left all 16 editor CSS
outputs and source maps identical on both Node and Bun in sync and async modes.

## Color values

Run `node scripts/sass-helpers-conformance/color-values.cjs` and repeat with Bun.
The tests install [vcolorjs-io](../../packages/vcolorjs-io) alongside
[vimmutable](../../packages/vimmutable) in the same isolated Sass host.

Against Color.js 0.7.1, 960 seeded inputs exercise all 15 target spaces,
14,400 conversions, 14,400 gamut decisions, 1,920 mappings into sRGB, 960
unmapped CSS strings and 64 additional hue mixes. Numerical comparisons allow
less than 0.000002 per channel and require matching missing values. A separate
neutral Lab test covers the deliberate absence of a computed hue when conversion
leaves only rounding noise. The sync and async Sass checks send real colors
through JavaScript callbacks, including a missing red channel and missing alpha.

The compiler imported Color.js while compiling the editor stylesheets but created
no JavaScript colors on that path. With both replacements loaded, all 16 CSS
outputs and source maps matched on Node and Bun in both compilation modes.
The [benchmarks](../../packages/vcolorjs-io/bench/results) measure operations
inside the JavaScript color API, independently of Sass compilation and startup.

## Protocol

Install both controls with `npm ci --ignore-scripts` in this directory and in
`application`. Run `node protocol.cjs` and `bun protocol.cjs`. The application
lock pins Sass Embedded 1.109.0 and @bufbuild/protobuf 2.11.0. The current
control pins Sass Embedded 2.3.0 and @bufbuild/protobuf 2.17.0.

Each host loads its original generated schema through
[vbufbuild-protobuf](../../packages/vbufbuild-protobuf). For each version,
the checks compare 39 messages, seven enums and 659 initializers, including
cross-decoding and exact wire bytes. Each compiler also runs a synchronous
callback, four concurrent asynchronous requests, an invalid stylesheet and
a successful retry on the same connection. A separate application check
compared all 16 editor stylesheets and their maps in both modes on Node and
Bun. No application sources are required for the public checks.

## Streams

Use the two controls described [above](#protocol). Run `node streams.cjs` and
`bun streams.cjs`. The original Sass packet transformer reads 240 packets
split and combined across simulated pipe reads. Eight routes share 4,096
events with independent cancellation. The checks compare upstream with
[vrxjs](../../packages/vrxjs) in isolation and run the compiler with vrxjs
and vbufbuild-protobuf together. The asynchronous compiler stays open across
multiple requests, a failed parse and a recovery. The separate 16-stylesheet
application comparison also passed with the pair installed together.

The [stream benchmarks](../../packages/vrxjs/bench/results) measure setup,
eight-way routing, the real packet decoder and teardown. They exclude
compiler startup and stylesheet compilation.
