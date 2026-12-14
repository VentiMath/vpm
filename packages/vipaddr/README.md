# vipaddr

IP address parsing, formatting, subnet matching and special-range classification
with zero runtime dependencies. This independent implementation targets the
`ipaddr.js` 2.5.0 API and the 1.9.1 calls made by `proxy-addr` 2.0.8.

```js
const ipaddr = require('vipaddr');
// Also: import ipaddr, { IPv4, IPv6, parse } from 'vipaddr';

const address = ipaddr.parse('192.0.2.42');
address.match(ipaddr.parseCIDR('192.0.2.0/24')); // true
ipaddr.process('::ffff:192.0.2.42').toString();  // '192.0.2.42'
ipaddr.process('::192.0.2.42').kind();          // 'ipv6', preserving the bits
```

## Improvements

- **Network-order values.** IPv4 parses to one unsigned 32-bit value. IPv6
  parses each side of a compression marker and keeps four words. Matching
  counts the common high bits of the first differing word. Masks, subnet
  boundaries and range classification use the same representation.
- **Stable CIDR tuples.** Matching reads the indexed address and prefix once.
  A custom iterator cannot replace them or substitute a different range list.
- **Bounded, numeric prefix lengths.** `match()` and mask generation require
  finite integers in 0–32 or 0–128. Both comparison releases can report a match
  for an unrelated address when the prefix is NaN or negative; an infinite
  prefix can make their matching loop fail to terminate. VPM rejects these
  values before matching.
- **Validated, isolated address state.** Constructors require integer parts or
  bytes within range, copy the input, and read its length and each used element
  once. Sixteen-byte IPv6 inputs are checked before combining bytes. Fractions,
  strings, NaN and out-of-range bytes cannot enter the stored address. Public
  arrays are snapshots; changing them cannot change later matching results.
- **Direct mapped-address operations.** Checking the mapped `/96` prefix uses
  three word comparisons. Conversion reads the remaining word directly.
- **Preserve IPv6 bits.** `::192.0.2.1` is an IPv4-compatible IPv6 representation,
  distinct from `::ffff:192.0.2.1`. Upstream 2.5.0 inserts the mapped marker into
  the former; VPM preserves its actual bits and IPv6 family. `process()` converts
  only addresses containing the mapped marker.
- **Complete declarations.** Self-contained types cover validated constructors,
  family-specific matches, read-only state properties, parser results, zones,
  formatting, and all CIDR helpers. Both instance and global `subnetMatch` work;
  upstream 2.5.0 declares instance methods that its runtime does not implement.

## Contract and compatibility

Global functions are `parse`, `parseCIDR`, `isValid`, `isValidCIDR`, `process`,
`fromByteArray` and `subnetMatch`. `IPv4` and `IPv6` provide static parsing,
validation, mask generation, network-address and last-address calculations.
`broadcastAddressFromCIDR` retains the upstream method name for IPv6, where its
result is the last address in the subnet; IPv6 has no broadcast delivery.
See [the declarations](index.d.ts) for the complete API.

Default IPv4 parsing preserves the validated `inet_aton` forms in 2.5.0:
one to four components, decimal, leading-zero octal, and `0x`/`0X` hexadecimal.
For strict text, use `IPv4.isValidFourPartDecimal` or
`IPv4.isValidCIDRFourPartDecimal`: exactly four unpadded decimal components.
The 1.9.1 baseline lacks two-/three-component forms and mishandles uppercase
`0X` and some malformed octal inputs; VPM follows 2.5.0 here. This is an address
library, not a URL parser, and retaining legacy numeric forms is deliberate.

IPv6 accepts eight hexadecimal groups with optional `::` compression and a
strict four-component decimal dotted tail. Each hex group has at most four
digits; `::` must replace at least one group. Dotted tails reject octal, hex and
leading-zero octets. Zone identifiers use nonempty ASCII unreserved characters
(`A–Z`, `a–z`, digits, `_ . ~ -`), preserve case, and are not URI-decoded.
`%25en0` means the literal zone `25en0`. Matching compares address bits and ignores
zones, matching upstream; network/last-address helpers return an unscoped address.
Canonical IPv6 formatting compresses the longest zero run of at least two groups,
choosing the leftmost tie. It uses lowercase hex, including the final mapped parts.

All parsers consume the entire input, including rejecting trailing newlines.
`IPv4.parser`/`IPv6.parser` return validated parts or null, and
`isIPv4`/`isIPv6` fully validate bounds; upstream sometimes uses these APIs as
syntax-only checks. Predicates accept unknown values and return false for
non-strings. Parsing a non-string throws TypeError; invalid address/CIDR syntax
throws RangeError. CIDR text requires decimal digits after `/` and the family's
prefix bound. Numeric API prefixes are never coerced from strings.

`new IPv4(parts)` accepts four bytes. `new IPv6(parts, zoneId?)` accepts eight
16-bit parts or sixteen bytes. Both accept numeric array-like objects, including
typed arrays. `fromByteArray` accepts four or sixteen bytes. The `octets`, `parts`
and `zoneId` properties are read-only prototype getters over private state;
arrays returned by getters, `toByteArray` and `toJSON` are fresh mutable copies.
`JSON.stringify` preserves upstream's `{ octets }` / `{ parts, zoneId? }` shape.
Own-key enumeration, object spreading and descriptor reflection therefore differ
from upstream's mutable own properties. Classes remain extensible, and getter or
proxy-trap exceptions propagate. Static factories return the base family class,
as upstream does, even when called through a subclass or detached from the class.

`match` requires an address from the same family and the same loaded `vipaddr`
copy, plus a prefix or a two-element CIDR tuple. It does not match an IPv4 address
against an IPv6 address implicitly. `subnetMatch` accepts single tuples or lists
of tuples, considers own enumerable range names in order, skips valid subnets of
the other family, and rejects malformed entries it encounters. A custom fallback
value is returned unchanged; null or undefined selects `unicast`.

`SpecialRanges` reproduces the 2.5.0 data snapshot and precedence, with frozen
tables, tuples and address objects. `range()` uses an internal snapshot;
customization belongs in `subnetMatch`, not mutation of the built-in tables.
These labels are not a live IANA registry or a proxy-trust policy. The exported
module object is frozen. There are no runtime dependencies or global caches.

## Verification

The [verification record](test/verification.json) covers 23 local tests plus
the 67 upstream cases run on each implementation. Seven assertions have explicit
VPM expectations for family validation, IPv4-compatible IPv6 and error wording.
There are no skipped package tests.

The suite includes 20,000 address round trips, 5,000 subnet operations compared
with independent BigInt arithmetic, 3,000 range classifications, all 162 mask
lengths and all 160 single-bit prefix boundaries. It also checks tuple access,
detached static factories, scope handling and the original comparison hashes.

The [HTTP archive checks](../../scripts/express-conformance/archives.cjs)
use the installation reached through Express and its proxy dependency. They
include both module systems and TypeScript consumers. The [process benchmarks](bench/README.md)
compare the current target and VPM. Earlier JSON records cover older code.

```sh
node --test packages/vipaddr/test/*.test.cjs
bun test packages/vipaddr/test
node scripts/express-conformance/archives.cjs
```

## Distribution and provenance

This workspace package targets Node 24+ and Bun. It has no public release yet.
The parsers, address operations and matching logic are written in house.
The static special-range data preserves the upstream 2.5.0 labels and order.
The original implementations are comparison fixtures and stay out of the archive.
See [provenance](PROVENANCE.json), the [MIT notices](LICENSE) and the
[proxy fixture license](test/fixtures/proxy-addr-2.0.8.LICENSE).
