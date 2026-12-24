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
