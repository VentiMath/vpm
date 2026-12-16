# Express compatibility fixture

This isolated test project runs Express 5.3.0's upstream unit and example
acceptance suites against vexpress. It is outside the workspace and is excluded
from every runtime archive. Its npm dependencies are pinned test infrastructure
and original comparison implementations, not dependencies of vexpress.

```sh
npm --prefix scripts/express-conformance ci --ignore-scripts
node scripts/express-conformance/run.cjs
bun scripts/express-conformance/run.cjs
node scripts/express-conformance/run.cjs --upstream
node scripts/express-conformance/run.cjs --unadapted
bun scripts/express-conformance/run.cjs --upstream --all-runtime-tests
```

`--upstream` runs the original implementation and original assertions.
`--unadapted` runs vexpress with original assertions, intentionally exposing the
eight documented expectation differences. `--all-runtime-tests` re-enables six tests
that fail on Bun 1.4.0 with both implementations. `OUTPUT` writes the full Mocha
JSON report. Mocha writes its report synchronously to a temporary file, avoiding
pipe truncation during forced process exit on Bun/Linux. Tests require local HTTP ports; the runner removes its temporary
checkout and uses bounded test/process timeouts. `--exit` ends the isolated test
process after Mocha completes; it is not a resource-leak test.

The compressed fixture contains unmodified package metadata, source, tests,
examples and LICENSE from Express commit
`cf6722bf89a86905281d9160b6482e08166b5ef0`. Its SHA-256 and the npm source's verified
SHA-512 are recorded in [vexpress provenance](../../packages/vexpress/PROVENANCE.json).
The runner redirects only the package entry and tests' private-utils import to
vexpress. `NODE_PATH` makes isolated template-engine dependencies visible.
The original source remains available inside the fixture and carries its MIT license.

[adapt.cjs](adapt.cjs) adjusts eight diagnostic expectations. Four check
strict JSON scalar errors, three check invalid cookie options and one checks
Vary. All request outcomes retain the original assertions. The verifier,
form-limit and whitespace-only diagnostics now match the original suite.
Fractional `parameterLimit` values, `*/html` Accept ranges and `.5` quality
values also run with the original assertions.

Every source replacement checks its expected occurrence count. Tests are not
allowed to fail and errors are not swallowed. On Node 24, both the unmodified
upstream control and adapted vexpress run pass all 1,261 tests. The unadapted
vexpress run passes 1,253 and fails the eight expectations listed above.

[runtime.cjs](runtime.cjs) marks six cases pending on Bun after reproducing the
same failures against unchanged Express: two overlong filesystem paths, three
non-chunked transfer-coding responses and one invalid newline-bearing header.
The remaining 1,255 pass against vexpress. This is an explicit runtime coverage
boundary; it does not claim those six behaviors are fixed.


## Independent runtime and installed callers (2026-12-05)

[Verification record](rewrite-verification.json).

The independently written vexpress 5.3.0 runtime is checked with the same pinned
upstream assertions and documented error-wording adapters. Intermittent ephemeral-server socket/mismatched-response failures were observed
in unchanged upstream controls too. Exploratory agent/delay changes did not
eliminate them and were not retained. No retries or changed HTTP assertions are
part of the acceptance gate.

`callers.cjs` runs nine requests through unchanged Functions Framework 5.0.2 and
Firebase Functions 7.4.0 adapters, on VPM and `--upstream`, using isolated module
cache substitutions supported by Node and Bun. It needs `scripts/consumers` installed.

`archives.cjs` packs the recursive VPM HTTP dependency closure and verifies fresh
and frozen npm/Bun installs. Root and transitive archive locators are identical so
Bun installs one router instance. Both runtimes then run the HTTP/router regressions and route-pattern corpus, real HTTP/callable adapters, ESM/CJS identity and TypeScript 7
consumers against the installed packages. The complete Express acceptance suite
runs by default for each installation manager; `--acceptance` additionally runs
the complete router suite. Both remain separate required CI steps too. It needs
both conformance fixtures installed.

The December 9 CI follow-up updates only the documented `res.vary()` error-message
adapter after the independent Vary rewrite. Node passes all 1,261 Express cases;
Bun passes 1,255 with the six existing runtime exclusions. Making Express
acceptance mandatory in the archive gate catches this class of integration miss
before pushing.

A further December 9 transport check found that Supertest 6.3.4 tests Node's
private `_handle` before closing its temporary HTTP server. Bun 1.4.4 has no
`_handle`: a direct probe confirmed the original helper left its server listening
after the request completed. [dependencies.cjs](dependencies.cjs) uses the public
`server.listening` guard on Bun in a disposable Supertest copy.

On December 10 the full archive gate received an unrelated local application's
HTML in one request. A controlled reproduction established a second transport
fault: on macOS a default IPv6 listener and an IPv4-only listener can occupy the
same port, while Supertest always connected to `127.0.0.1`. The fixture now uses
`::1` for an IPv6 server and `127.0.0.1` for IPv4, equally for upstream and VPM.
The two upstream `req.ip` cases keep exact address assertions; their shared
expected-address helper is adjusted from mapped IPv4 to `::1` for this transport.
No public Express behavior or test exclusion is changed.

`node scripts/express-conformance/transport.cjs` (also Bun) reproduces the wrong
server with original Supertest, verifies the corrected server, checks explicit
IPv4 and verifies ephemeral cleanup. The two servers bind to `127.0.0.1` and
`::1` explicitly, since an IPv6 wildcard can claim the IPv4 port on Bun/Linux.
The [transport record](transport-verification.json)
retains the earlier failures and the new evidence. This establishes the address
mismatch, but cannot identify every older failure retroactively. Full acceptance
failures still fail the archive gate after the remaining checks finish. No retries
or delay-based workarounds are built into the gate.

The [route-compiler verification record](path-rewrite-verification.json) adds the
independent vpath-to-regexp compiler, the CI-discovered redirect/Router diagnostic
fixes and the completed offline backend gate to the earlier rewrite evidence.

The [vparseurl verification record](parseurl-verification.json) adds the independent
request-URL/cache implementation, all 50 original/regression parser tests and
517 tests per installed HTTP closure. The local Bun HTTP-response mismatch is
retained alongside the unchanged upstream control that also reproduced it.

The independent `vsend` delivery runtime is included in these exact archives. Its
30 focused HTTP/lifecycle tests and installed types join the existing regression
suites, along with 19 vserve-static cases, bringing that installed-runtime run to 566 cases. The independent `vms` and
`vdebug` follow-up adds 30 tests, for 596 total, plus both type consumers and
Chrome console/storage checks from each installed archive. Its separate
[139-case upstream gate](../send-conformance/README.md) runs on Node and Bun.

Install `scripts/debug-conformance` dependencies before running the archive gate;
its browser fixture compares the installed logger against debug 4.4.3.

The independent `vstatuses` and `vhttp-errors` follow-up adds 22 focused tests,
for 618 per installed runtime. The installed current statuses 3 named exports
and explicit `/legacy` HTTP entry are checked separately, including TypeScript.
Install `scripts/statuses-conformance` for its pinned current control.

The independent `vencodeurl` adds 24 tests, for 642 per installed runtime.
The archive gate checks its current named API and explicit legacy coercion entry
independently, including both type surfaces and unchanged HTTP callers.

The independent `vescape-html` adds 19 tests, for 661 per installed runtime across
15 test files. Its exact six-file archive, declarations and HTTP callers are
verified along with the URL encoder.

The independent `vetag` adds 10 tests (671 across 16 files per installed runtime),
current SHA-256 and explicit legacy tag entries, and both type consumers.

The independent `vfresh` adds 15 tests (686 across 17 files per installed runtime),
current conditional-response APIs, explicit legacy cache-policy checks and types.

The independent `vee-first` adds 26 tests (712 across 18 files), including generated
event races, throwing removal hooks and rollback. Installed ESM/CommonJS identity
and declarations join its unchanged upstream acceptance suite.

The independent `von-finished` adds 29 lifecycle tests, for **741 tests across
19 files per installed runtime**. Current writableEnded behavior, async-context
cleanup, actual sockets and declaration consumers are included.

The independent `vfinalhandler` adds 31 local tests, for 772 across 21 files per
installed runtime, including actual HTTP/1 and HTTP/2 terminal responses. Its
complete dependency closure, module identity and declarations are checked.

The independent `vcontent-type` adds its current validators and 18 local tests,
for **790 tests across 22 files per installed runtime**. Each npm/Bun installation
runs both Node and Bun, real caller adapters, module identity checks and TS7
consumers; no runtime/fixture workspace symlinks are used by installed packages.

The independent `vmedia-typer` current/legacy entries add 14 tests: 804 across
24 files per installed runtime, including strict bare types, old caller spaces,
all UTF-16 units, round-trip suffixes and declaration consumers.

The independent `vtype-is` class and legacy adapter add 21 tests: 825 across
26 files per installed runtime, with compiled patterns, own parameter matching,
body/header validation and both public APIs' TypeScript consumers.

The [media/type matching verification record](../type-is-conformance/verification.json)
records this combined gate, current upstream acceptance, isolated benchmarks and
the local Express failures as well as passing controls. Install
`scripts/type-is-conformance` before running the shared package tests.

## Listener and proxy coverage (2026-12-13)

The 40-archive check initially ran 1,429 tests across 50 files for each combination of
installer (npm or Bun) and runtime (Node 24 or Bun). It resolves `vonce` through
the installed `vexpress` package, then `vproxy-addr` and its `vforwarded` and
`vipaddr` dependencies along the same path. All four are included in the
TypeScript consumer checks.

The [callback tests](../../packages/vonce/test/verification.json) check the
intentional difference in `onceError` mutability. The [address tests](../../packages/vforwarded/test/verification.json)
include the full original suite. Express listens on loopback for a decorated
startup callback and for requests with space- and tab-padded hops, native
IPv6, mapped and compatible addresses. The address and proxy suites also
run their pinned npm controls alongside the VPM cases.
The installed suite also needs the pinned `scripts/statuses-conformance`
fixture for the status table comparison.

## Warning coverage (2026-12-14)

The installed check resolves `vdepd` from both Express and Router and confirms
that they share one module. The suite covers deprecated redirect arguments,
parameter and handler warnings, and the original 89 cases against each target
in isolated processes. Only the V8-specific stack-hook and code generation
checks are skipped on Bun. The package and browser entries also run through
the [archive gate](../check-media-archives.cjs).

## Request limit coverage (2026-12-14)

Resolve `vbytes` through both `vbody-parser` and `vraw-body` under the installed
Express package. Both must resolve the same library. Verify rejection of malformed
limits and check a decimal just below one kilobyte through each actual reader.
The original 30 cases run against bytes and VPM with documented error contracts.

Both npm and Bun frozen installs passed 1,559 package tests on Node and 1,557
on Bun with two V8-only skips across 54 files. The separate Express suite
passed 1,261 cases on Node and 1,255 on Bun with six pending and no failures.

## Query and form parsing

The installed Express and body-parser copies must resolve the same `vqs`.
Run its query, serialization and TypeScript checks against that installed
package, including encoded bracket assignments and sparse conflicts.

## Request character decoding

Resolve `viconv-lite` from the installed body-parser and raw-body packages.
Require one shared implementation and test the archive against all public
encoding names and the type consumers. Source fixtures stay in the test tree.

The installed `vraw-body` suite reads through the exact path resolved from
`vbody-parser`. It exercises producer buffer reuse, length and byte limits,
incremental decoding, aborts and async context. Its declarations are compiled
against the same installed dependency tree.

The installed `vbody-parser` suite runs through the copy selected by Express.
Both install managers exercise the JSON, raw, text and form subpaths, the
Functions raw-byte hook and decoder teardown on disconnect. The 40-package
suite now passes 1,664 tests on Node and 1,661 on Bun with three skips.
