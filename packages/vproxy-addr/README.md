# vproxy-addr

An independent implementation of `proxy-addr` 2.0.8 for Express. The caller
specifies the proxy policy. Both runtime dependencies are VPM packages.
[vforwarded](../vforwarded) extracts the chain, and [vipaddr](../vipaddr) validates
address syntax.

```js
const proxyaddr = require('vproxy-addr');
// Also: import proxyaddr, { all, compile } from 'vproxy-addr';

// Compile once when configuring the application.
const trust = proxyaddr.compile(['loopback', '10.0.0.0/8']);
const request = {
  socket: { remoteAddress: '127.0.0.1' },
  headers: { 'x-forwarded-for': '198.51.100.7, 10.0.0.1' },
};
proxyaddr(request, trust);     // '198.51.100.7'
proxyaddr.all(request, trust); // ['127.0.0.1', '10.0.0.1', '198.51.100.7']
```

## Improvements

- **One parse per candidate.** The caller uses `vipaddr`'s validated public
  parsers directly. Upstream validates and then parses again. VPM avoids address
  instances, copied public state, and repeated prefix validation on the request
  path. Its private rules were already validated at compilation.
- **Compiled intervals.** The compiler sorts ranges within each address family
  and merges overlapping intervals. A single interval needs only endpoint
  comparisons. Multiple intervals use binary search. IPv4 uses unsigned
  integers and IPv6 compares eight 16-bit groups in network order.
- **Direct mapped matching.** Valid mapped subnets become IPv4 rules once.
  Mapped candidates use their final two words directly, without conversion
  objects or formatting and reparsing.
- **Complete zero-prefix support.** `/0` and the IPv4 zero netmask are accepted.
  Upstream rejects these valid prefixes. IPv4 and native IPv6 remain separate
  policy families, as described below.
- **Strict, isolated configuration.** Arrays are read without calling their
  `slice`, iterator or species hooks. Their length and each entry are read once.
  Inherited entries, holes and nonstrings are rejected. The resulting policy
  contains private numeric values and cannot change when the input array changes.
  Prefix syntax consumes the entire suffix, including rejecting trailing newlines.
- **VPM extraction and parsing.** HTTP tab whitespace, own-header lookup and
  snapshotted request fields come from `vforwarded`. Complete IP validation,
  preserved IPv4-compatible IPv6 bits and documented legacy IPv4 forms come
  from `vipaddr`.

## API and trust semantics

`proxyaddr(request, trust)` returns the furthest reached string, or undefined
when the selected socket address is unavailable. Trust is required: a compiled
or custom callback, a single configuration string, or an array of strings.
Passing raw configuration compiles it on every call. Retain a compiled predicate
for repeated requests. Booleans and hop-count numbers are Express settings, not
arguments to this package. Express converts those settings to callbacks first.

`all(request, trust?)` returns a fresh mutable array, socket first, then nonempty
`X-Forwarded-For` entries from right to left. Omitted or null trust returns the
entire extracted chain. With trust, traversal stops at the first untrusted hop
and **includes that hop**. Nothing farther away is selected. The furthest entry
is never passed to the predicate, so a one-address request never calls it.

Custom callbacks receive `(address, index)`, with index zero for the socket.
The socket address can be undefined. Callback results use ordinary synchronous
truthiness, matching upstream; Promises are not awaited. Callbacks receive
original text, may accept opaque tokens, and exceptions propagate unchanged.
The header/socket chain is extracted before callbacks run, so later request
mutations do not change the current traversal. A selected client string need not
be a valid IP; compiled policies validate only the intervening hops they examine.

`compile(configuration)` returns a predicate `(address, index?) => boolean`.
It ignores the optional index and returns false for malformed or nonstring
candidates without coercion. An empty array compiles to a predicate that always
returns false. Configuration accepts:

- Literal IPv4 or IPv6 addresses, with `/32` or `/128` implied.
- CIDRs, with decimal prefixes from 0–32 or 0–128. Host bits are masked out.
- IPv4 netmasks, such as `10.0.0.0/255.0.0.0`, with contiguity checked by
  `vipaddr`. Valid dotted legacy numeric forms and hexadecimal masks also work.
- The case-sensitive names `loopback`, `linklocal` and `uniquelocal`, retaining
  upstream's networks: `127.0.0.0/8` and `::1/128`; `169.254.0.0/16` and
  `fe80::/10`; and `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7`.

Configuration strings do not trim whitespace or split comma-separated lists.
Those transformations belong to Express's setting parser. Invalid configuration
throws TypeError. Getter/proxy errors propagate. The module export is frozen;
compiled functions remain ordinary functions with private configuration.

### IPv4 and IPv6 boundaries

Mapped addresses (`::ffff:192.0.2.1`) are treated as their IPv4 equivalents.
Mapped subnet prefixes **at least 96** become IPv4 prefixes after subtracting
96: `::ffff:10.0.0.0/104` equals `10.0.0.0/8`. Mapped prefixes below 96 grant
no trust to either family, preserving the safeguards already in upstream 2.0.8.
Native IPv6 never matches a mapped rule, and IPv4/mapped candidates never match
a native IPv6 rule, even a broad `::/0`.

Consequently, `0.0.0.0/0` trusts any valid IPv4 or mapped address; `::/0` trusts
any valid native IPv6 address. Both rules are needed to cover both families.
`::192.0.2.1` preserves its actual bits and remains native IPv6. Scoped IPv6
uses `vipaddr`'s zone grammar; matching compares address bits and ignores zones,
as upstream does.

### Intentional compatibility changes

VPM adds zero prefixes/netmasks and rejects a trailing newline in a numeric
prefix. `all(request, false)`, `all(request, 0)`, `all(request, '')` and other
invalid policies throw instead of silently treating a falsy value as omitted
trust. `all(request)` and `all(request, null)` keep the original extraction
behavior. Array entries must be own strings; array holes and coercible objects
cannot become policy entries. Input methods such as `slice` are not invoked.
The address and header differences documented in the two dependencies also
apply, including tabs, inherited headers, strict malformed-input rejection,
current validated `inet_aton` forms, and preserved compatible-IPv6 bits.

## Verification

The [verification record](test/verification.json) covers all 88 upstream
cases on both implementations plus 20 local tests per runtime. The suite
compares 7,140 generated candidates against independent BigInt calculations,
checks all 162 prefix lengths, tests each short mapped prefix and compares
3,000 generated requests with both the original stack and the upstream caller
using VPM dependencies. A shuffled policy with 518 entries exercises duplicates,
overlap, holes between disjoint networks and the endpoints of both families.

The [HTTP archive checks](../../scripts/express-conformance/archives.cjs) load
the package through the installed Express caller. Loopback requests verify
`req.ip` and `req.ips` across native and mapped chains, including a change
from a mapped address to a compatible IPv6 address with the same low bits.
[Benchmarks](bench/README.md) separate setup, predicate lookup and selection.

```sh
node --test packages/vproxy-addr/test/*.test.cjs
bun test packages/vproxy-addr/test
node scripts/express-conformance/archives.cjs
```

## Distribution and provenance

This workspace package targets Node 24+ and Bun. It has no public release yet.
The runtime is written in house. Registry sources are test controls and stay
out of the package. See the [declarations](index.d.ts), [MIT notices](LICENSE)
and [provenance](PROVENANCE.json).
