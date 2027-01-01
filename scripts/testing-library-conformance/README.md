# Testing Library comparisons

The dependencies in this directory are pinned comparison controls. None ship
inside the VPM packages. Use Node 24 and Bun 1.4.4 from the repository root.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts --no-audit --no-fund
```

## Diagnostic colors

The site at `0016f83a` loads Testing Library DOM 10.4.1, pretty-format 27.5.1
and ansi-styles 5.2.0. The fixture bundles the unmodified caller twice.
One bundle uses its original style table. The other resolves the same import
to `vansi-styles` and checks the build inputs for accidental upstream code.
The cases compare highlighted and plain registration markup, truncation,
a custom palette, missing-button diagnostics and an invalid theme.

Direct checks compare the existing palette and the 7.0.0 public style pairs,
color groups, name arrays, control codes, 256 palette indices, 6,088 RGB
triples and 8,192 hex inputs. The package's own tests cover rejected channels.

```sh
node scripts/testing-library-conformance/ansi-contract.cjs
bun scripts/testing-library-conformance/ansi-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vansi-styles scripts/testing-library-conformance/ansi-contract.cjs
```

The archive check uses fresh offline npm and Bun installs and their frozen
lockfiles. Both runtimes run the tests and comparisons against the installed
package. TypeScript checks its CommonJS and ES module entry points.

[Benchmarks](../../packages/vansi-styles/bench/results) compare the site's
5.2.0 dependency with VPM. Each process resolves six theme keys and formats a
small registration form through the caller. The lookup cost is a small part
of the DOM operation. The first Node recording was sensitive to process order.
The [second recording](../../packages/vansi-styles/bench/results/node-recheck.json)
is retained alongside the first.

## Role queries

The comparisons exercise the public role properties and element indexes.
The runtime defines HTML associations once and builds the forward and
reverse indexes from them. Published role names, constraints and property
defaults are compatibility data. The VPM implementation imports no upstream
role definitions, generation scripts or comparison libraries.

The 5.3.2 control reports four conflicting lookups. For each one,
`elementRoles.entries()` lists the first role below, but calling
`elementRoles.get` with a copy of that same descriptor returns the second.

| HTML descriptor | Listed role and VPM result | 5.3.2 lookup |
| --- | --- | --- |
| Unscoped `aside` | generic | complementary |
| Nested `footer` | generic | contentinfo |
| Nested `header` | generic | banner |
| Grid-scoped `td` | gridcell | cell |

The 5.3.2 reverse map also repeats an input of type URL with a list in
the combobox entries. VPM stores it once. Testing Library builds selectors
from the entries and deduplicates tag names. The fixes affect direct
lookups and enumeration. They do not imply a change in how the caller
handles ancestor constraints.

```sh
node scripts/testing-library-conformance/aria-contract.cjs
bun scripts/testing-library-conformance/aria-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs varia-query scripts/testing-library-conformance/aria-contract.cjs
node scripts/testing-library-conformance/aria-browser.cjs
```

The contract checks all role property sets in 5.3.0 and 5.3.2, all 112
current HTML descriptors and 55 reverse lists. The browser and jsdom
checks compare Testing Library DOM 10.4.1 and Jest DOM 6.9.1 before and
after replacing the role dependency in both. They cover implicit and explicit
roles, filter errors, checked states, named controls and changing a text
field into a combobox or a single select into a listbox.

[Benchmarks](../../packages/varia-query/bench/results) compare aria-query
5.3.0 against VPM in isolated processes. The first two cases measure state
filter checks and selector construction. The third queries a five-button
scratchpad in jsdom through the unchanged Testing Library DOM bundle.
Module setup and DOM construction are outside the timed loop.

## VentiMath comparison for colors and roles

An isolated checkout of VentiMath at `dbce347b` used a frozen Bun 1.4.4
installation. The control used the original lockfile resolutions. For the
second run only, the packages packed from VPM were linked at the dependency
paths used by pretty-format (ansi-styles 5.2.0), Testing Library DOM
(aria-query 5.3.0) and Jest DOM (aria-query 5.3.2). Bun's resolver confirmed
the VPM targets from each caller. The suite used the site's original test
preload with coverage off, running files in separate processes.

All 137 frontend test files containing `ByRole(` passed in both runs.
The per-file totals matched, with 1,297 passing tests each time. This is
evidence for the two test dependencies together. Neither was installed
in the application repository or published.

## Matcher indentation

Jest DOM 6.9.1 sends both halves of its assertion messages through redent
3.0.0. The control pins indent-string 4.0.0 there and compares the modern
6.0.0 API separately. The generated cases span five line endings, whitespace,
Unicode and multiline values. For blank CRLF lines the current version is
the reference. Both upstream versions interpret dollar replacement tokens
in prefixes. The VPM tests require literal insertion.

The caller check compares five real `toHaveTextContent` failure messages with
and without the alias. The [benchmarks](../../packages/vindent-string/bench/results)
time single calls and the unmodified redent caller in isolated processes.

```sh
node scripts/testing-library-conformance/indent-contract.cjs
bun scripts/testing-library-conformance/indent-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vindent-string scripts/testing-library-conformance/indent-contract.cjs
```

## DOM diagnostics

VentiMath at `dbce347b` installs a node inspection hook in its test preload.
The hook calls `prettyDOM(element, undefined, { highlight: false })`. The
comparison runs that path, highlighting, custom themes, filtering, truncation,
depth limits and missing-control errors through Testing Library DOM 10.4.1.
Its element serializer runs unchanged. The build inputs verify that the VPM
bundle uses both `vpretty-format` and `vansi-styles`.

In Chrome and jsdom, 49 markup results, two errors and five DOM collections
match the original, including a second document in an iframe. Direct checks
compare 24 inputs with 27.5.1 and 30.5.1. Ten option sets run against each
and two width limits run against 30.5.1 for 528 comparisons. The archive
test installs both packages offline with npm and Bun. Bun needs a local
override for the private archive of `vansi-styles` to satisfy the nested
version. A public release must pin that dependency inside the archive.

```sh
node scripts/testing-library-conformance/format-contract.cjs
bun scripts/testing-library-conformance/format-contract.cjs
node scripts/testing-library-conformance/aria-browser.cjs --format
node scripts/testing-library-conformance/leaf-archives.cjs vpretty-format scripts/testing-library-conformance/format-contract.cjs
```

The [benchmarks](../../packages/vpretty-format/bench/results) compare the
plain inspection hook, a highlighted form and a failed role query. Each case
uses the original Testing Library code with the appropriate formatter.

### Application comparison for formatting and indentation

An isolated checkout at `dbce347b` used the frozen Bun 1.4.4 lockfile.
For the candidate run, Testing Library DOM resolved its formatter to packed
`vpretty-format` with `vansi-styles` and redent resolved its indenter to packed
`vindent-string`. Both paths were checked from the importing modules.

Two files failed in a first run with four concurrent workers on the original
dependencies. With two workers, the original and candidate passed all 1,297
tests in the same 137 site files containing role queries or text assertions.
A separate probe under the site preload also compared the node inspector,
a missing button and a text mismatch. All three strings matched byte for byte.
The two packages are candidates for the test stack. No app pin was changed.

For historical benchmark verification, use the revision that recorded the
report. The reports hash the entire comparison lockfile, which changes when
another control is added. For example, `da8ecaf2` contains the indentation
measurements before the separate 30.5.1 formatter control was added.

## Minimum indentation

VentiMath's contest person view tests check links to results, sources and
related people with Jest DOM 6.9.1. Failure messages use redent 3.0.0,
which reaches min-indent 1.0.1 through strip-indent 3.0.0. The fixture
pins those versions alongside the current strip-indent and redent controls.

The shared fixture generates 1,440 inputs across five line separators. It
also bundles the original Jest DOM matchers with and without a replacement
at the requested dependency. Six diagnostic strings must match byte for
byte, covering incorrect and missing attributes plus four multiline text
mismatches. The utilities in this fixture are standalone functions.
[Minimum indentation measurements](../../packages/vmin-indent/bench/results)
compare link text, matcher output and a 96-line input in separate processes.

```sh
node scripts/testing-library-conformance/min-contract.cjs
bun scripts/testing-library-conformance/min-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vmin-indent scripts/testing-library-conformance/min-contract.cjs
```

## Stripping margins

The default `vstrip-indent` callable is compared with both 3.0.0 and 4.1.1
on all 1,440 inputs. The 160 additional `dedent` comparisons cover LF and
CRLF text with surrounding blank lines. Three explicit differences concern
whitespace-only text, standalone CR, and Unicode line separators. Jest DOM
uses the default callable through redent and its six messages stay identical.

The [measurements](../../packages/vstrip-indent/bench/results) time stripping
including the margin scan. The archive check installs both local packages,
pinning the nested archive explicitly for Bun's empty offline cache.

```sh
node scripts/testing-library-conformance/strip-contract.cjs
bun scripts/testing-library-conformance/strip-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vstrip-indent scripts/testing-library-conformance/strip-contract.cjs
```

## Reindenting diagnostics

This check swaps only redent in the Jest DOM bundle. The formatter's own
bundle contains exactly four VPM modules. `vredent` combines `vstrip-indent`
and `vindent-string`, with `vmin-indent` providing the margin measurement.

The fixtures compare 22,176 calls with both redent 3.0.0 and 4.0.0. Separate
regression cases demonstrate that those versions can add spaces between
CR and LF when indenting empty lines, and lose a literal `$&` prefix. The
replacement preserves both. All six matcher diagnostics agree with the
unchanged library when using standalone matcher utilities.

The [measurements](../../packages/vredent/bench/results) include the original
Jest DOM attribute matcher reporting a wrong URL. Direct cases for all three
packages cycle through four values, with input generation and verification
outside the timed loop.

```sh
node scripts/testing-library-conformance/redent-contract.cjs
bun scripts/testing-library-conformance/redent-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vredent scripts/testing-library-conformance/redent-contract.cjs
```

### Contest links and Bun

In a temporary checkout of VentiMath at `dbce347b` the five PersonView tests
passed on the original lockfile and again with the four packed VPM modules.
Bun resolved all four from the corresponding importing modules. A separate
probe deliberately supplied an incorrect result URL and a missing title.

On Bun 1.4.4, Jest DOM 6.9.1 passes `this.utils.stringify` to a helper as a
detached function. Both installations reported `Expected this to be instanceof
ExpectMatcherUtils` before calling redent. Binding the matcher utilities to
their owner in the probe restored both URLs and the missing title in the
diagnostics. The baseline and VPM strings then matched byte for byte.
The VPM indentation packages do not patch the caller.

Run the [standalone reproduction](probes/bun-attribute.test.cjs) with
`bun test ./scripts/testing-library-conformance/probes/bun-attribute.test.cjs`.
It checks equivalent native behavior and requires readable diagnostics with
bound utilities. The check also allows a future Bun or Jest DOM fix.

## CSS identifiers

`vcss-escape` covers the css.escape 1.5.1 callable and its polyfill behavior.
Every UTF-16 code unit is checked in three positions against the installed
package. Chrome compares all single code units with its own implementation,
keeps the browser function intact and selects eleven target IDs. The form
check runs Jest DOM 6.9.1 unchanged with each escape function. It checks
positive and negative results for eleven field names.

```sh
node scripts/testing-library-conformance/escape-contract.cjs
bun scripts/testing-library-conformance/escape-contract.cjs
node scripts/testing-library-conformance/escape-browser.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcss-escape scripts/testing-library-conformance/escape-contract.cjs
```

The [benchmarks](../../packages/vcss-escape/bench/results) include the original
Jest DOM form matcher and direct calls on three groups of identifiers.

## DOM assertions

Bun 1.5.0 can bind a bare `expect` to its built-in runner even after a preload
sets `globalThis.expect`. The registration test supplies a runner and verifies
one call across CommonJS and ESM. The Bun probe checks the default runner
separately. With only the matcher import redirected in a temporary preload,
the application's five contest person tests passed on Bun 1.5.0 with both
the original and replacement modules, including all three link checks.

VentiMath at `0f2abd96` registers Jest DOM 6.9.1 in its test preload.
The three matcher calls in PersonView check a relative winner URL, an
external source URL and a person URL. An isolated copy passed all five tests
with either dependency. With the packed VPM dependency chain installed,
the original module removed, and its import and obsolete TypeScript
suppression replaced by `await import("vtesting-library-jest-dom")`,
the site's typecheck also passed.

The original preload lost the expected and received values on Bun 1.4.4
for a wrong URL, a missing title and a negated matching URL. Each failed
with an `ExpectMatcherUtils` receiver error. The VPM preload preserves the
receiver. The [Bun probe](probes/jest-bun.test.cjs) checks those failure
messages as well as empty attributes, asymmetric matches and form values.

The [contract](jest-contract.cjs) compares eight matchers with the app
version and Jest DOM 8.0.0 across HTML, SVG, text, shadow roots and multiple
windows. Additional checks cover form names containing punctuation and
controls associated by form ID. VPM groups controls by their actual names.
This path needs no selector escaping.

```sh
npm --prefix scripts/testing-library-conformance/current ci --ignore-scripts --no-audit --no-fund
node scripts/testing-library-conformance/jest-contract.cjs
bun scripts/testing-library-conformance/jest-contract.cjs
bun test ./scripts/testing-library-conformance/probes/jest-bun.test.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vtesting-library-jest-dom scripts/testing-library-conformance/jest-contract.cjs
```

The [measurements](../../packages/vtesting-library-jest-dom/bench/results)
compare matcher calls against 6.9.1 with the same working standalone
formatters. The wrong-link and missing-title cases include message creation.
The timed region excludes runner startup, DOM construction and stack traces.

## Published archive checks

Install both comparison fixtures as described above. Use the release's
commit in `ref` and a fresh output directory. Run the last check after
publication to verify all public files, including the checksum list.

```sh
ref=63bbb96877fc556a969e0d7383ffb36ae01556b8
out=$(mktemp -d)
for tag in vcss-escape-1.5.1 vtesting-library-jest-dom-8.0.0; do
  node scripts/pack-app-release.cjs --ref "$ref" --family "${tag%-*}" --tag "$tag" --out "$out/$tag"
  node scripts/check-app-release.cjs "$out/$tag"
  node scripts/check-app-release.cjs "$out/$tag" --published
done
```

Before publication Bun tries to fetch the embedded GitHub URLs even with
local overrides. For the staged matcher check, it installs the two standalone
helpers and we unpack the three other archives into the same directory.
The public check starts with empty caches and installs only the top-level
URL. Both npm and Bun must resolve the whole chain without overrides,
preserve the lockfile on a second install and match every package file hash.

## XML names

The site at `0f2abd96` creates jsdom 27.4.0 windows in the test preload
and in print preview tests. Tracing the original ProblemStatement,
PrintPreview and PersonView files recorded 3,110 `name` calls and 1,260
`qname` calls. Common names included `class`, `data-direction`,
`transform`, `style`, `g` and `mrow`.

[The contract](xml-names-contract.cjs) compares all code points in five
positions against xml-name-validator 5.0.0. Short mixed sequences and
conversion cases bring the total to 5,578,766 checks per runtime. A
forwarding wrapper also compares the actual calls from unmodified jsdom
during HTML, MathML and SVG creation, XML serialization and parsing,
including invalid names and namespace errors.

All 22 tests in those three files passed in a temporary site copy using
the original lockfile and again with the packed replacement resolved
from jsdom. [Measurements](../../packages/vxml-name-validator/bench/results)
include the predicates and a jsdom SVG group with two attributes.

```sh
node scripts/testing-library-conformance/xml-names-contract.cjs
bun scripts/testing-library-conformance/xml-names-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vxml-name-validator scripts/testing-library-conformance/xml-names-contract.cjs
```

## Custom element names

jsdom 27.4.0 checks the potential custom element syntax during ordinary
HTML element creation. Tracing the same 22 tests at `0f2abd96` counted 799
calls. The most frequent inputs were `div`, `span`, `td`, `input` and `label`.
The [benchmark](../../packages/vis-potential-custom-element-name/bench/results)
uses these tags both directly and through jsdom. Separate cases cover
candidate names and invalid input.

The [contract](custom-names-contract.cjs) compares 3,380,759 inputs with
is-potential-custom-element-name 1.0.1 on each runtime. It places every
code point first, before a hyphen and after a hyphen. Other cases cover
mixed four-character sequences and JavaScript string conversion.

Two independent jsdom windows check registry isolation, upgrading a
preexisting element, explicitly upgrading a detached element, unknown
HTML elements and reserved names. The wrapper verifies that jsdom
rejects all eight reserved names before calling the predicate.

The same ProblemStatement, PrintPreview and PersonView tests passed
with both packed VPM validators installed together in an isolated site
copy. The check resolved both imports from jsdom's own directory. The
site's dependency manifest and the test files were unchanged.

```sh
node scripts/testing-library-conformance/custom-names-contract.cjs
bun scripts/testing-library-conformance/custom-names-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vis-potential-custom-element-name scripts/testing-library-conformance/custom-names-contract.cjs
```

## MIME types

The [contract](mimetype-contract.cjs) compares the same 14,800 inputs
with each of whatwg-mimetype 4.0.0 and 5.0.0. It checks classification,
parameter ordering, serialization and rejection. It then substitutes
one constructor at both resolution sites and opens HTML, XHTML and SVG
windows, rejects a PNG document and parses four data URLs.

In an isolated site checkout at `ea5973e9`, both jsdom and data-urls
resolved the same packed vwhatwg-mimetype. All 71 tests in ProblemStatement,
PrintPreview, PersonView, MyDetailsSection and ClubHomeworkPage passed with
the original dependencies and again with the replacement. The direct
parser benchmarks compare against jsdom's 4.0.0. The SVG benchmark keeps
the entire data-urls caller and compares against its 5.0.0 dependency.

```sh
node scripts/testing-library-conformance/mimetype-contract.cjs
bun scripts/testing-library-conformance/mimetype-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vwhatwg-mimetype scripts/testing-library-conformance/mimetype-contract.cjs
```

## Web IDL conversions

The [contract](webidl-contract.cjs) checks 42,054 conversions on each
runtime, including string coercion, range enforcement, rounding, float
overflow and views of resizable, shared or detached buffers. It exercises
all 34 entries of webidl-conversions 8.0.1. Negative multiples of an
8-, 16- or 32-bit modulus after truncation produce positive integer zero
in VPM. The 3,420 occurrences in this boundary-heavy corpus explicitly
assert both upstream's negative zero and VPM's positive zero.

The caller checks substitute the conversion table before loading jsdom
and whatwg-url. They cover URL scalar repair, element attributes, checkbox
state, input size, mouse and custom events, a Blob and a window error.

All 71 site tests listed under [MIME types](#mime-types) passed with
both packed replacements installed together. A separate trace of the
original dependencies counted 210,939 DOMString and 12,647 boolean calls.
The mixed benchmark models their approximate 17 to 1 ratio. The jsdom
benchmark times setting and reading a real attribute. Site timings are
excluded from the benchmark.

The [recordings](../../packages/vwebidl-conversions/bench/results) show
lower times for single string arguments on both runtimes. For the mixed
batch, Node fell from 158 to 52 ns while Bun rose from 33 to 40 ns.
The difference for the jsdom attribute round trip was within control
variation on both runtimes.

```sh
node scripts/testing-library-conformance/webidl-contract.cjs
bun scripts/testing-library-conformance/webidl-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vwebidl-conversions scripts/testing-library-conformance/webidl-contract.cjs
```

## Object trees

The [symbol-tree contract](symbol-tree-contract.cjs) runs 5,000 seeded
edits on the same objects in independent trees, then compares every pair
of nodes. The 200,272 comparisons include parent and sibling links, child
counts, index invalidation, traversal bounds, filtering and position bits.
The caller checks substitute the package before loading jsdom and exercise
live collections, ranges, a node iterator, fragments, SVG and shadow slots.

An isolated site checkout at `c4125793` passed 117 tests in eight files
with the original dependencies and again with packed vsymbol-tree.
The files cover problem statements, print preview, contest people, trip
details, club homework, the longhand desk and two WARML timer suites.
A trace counted over four million parent calls and over half a million
child iterators, including calls made by the original library itself.

In the [recordings](../../packages/vsymbol-tree/bench/results), the weak
map lookup for a single parent cost 11 ns against 5 ns on Node. Iteration
uses record links directly. Moving a list item and checking its live
collection took 36% less time on Node and 23% less on Bun.

```sh
node scripts/testing-library-conformance/symbol-tree-contract.cjs
bun scripts/testing-library-conformance/symbol-tree-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vsymbol-tree scripts/testing-library-conformance/symbol-tree-contract.cjs
```

## Input arithmetic

The [contract](decimal-contract.cjs) compares 96,498 arithmetic results
with decimal.js 10.6.0, including remainders, 20-digit rounding, all nine
modes for snapping to a multiple, signed zero and non-finite values.
A separate process loads the original jsdom dependency. The test compares
195 input states before and after stepping, recording value, numeric
value, validity, step mismatch and exceptions. Cases include the duration
field, contest year and longhand ranges, dates and local reminders.

Both packed replacements together passed the 117 existing site tests
listed under [Object trees](#object-trees). A trace of those tests alone
showed no decimal operations. In a separate temporary test, the real WARML
LocalTimer rendered at 125 seconds. Its numeric input stepped to 126 and
then 124. Changing it to 120.5 delivered a numeric callback and reported
a step mismatch. This check passed with original and packed dependencies.
No changes to the application are required to run the public contract.

The [measurements](../../packages/vdecimal-js/bench/results) show less
time for the duration arithmetic and date step on both runtimes. The
jsdom slider cycle was 33% faster on Bun. Node's slider and fractional
mismatch cases changed direction between processes, and Bun's fractional
base case overlapped control variation. Those results are inconclusive.

```sh
node scripts/testing-library-conformance/decimal-contract.cjs
bun scripts/testing-library-conformance/decimal-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vdecimal-js scripts/testing-library-conformance/decimal-contract.cjs
```

## XML characters

The [contract](xmlchars-contract.cjs) checks 12 predicate exports over
all Unicode code points, including surrogate values. It compares 13,369,344
predicate results and 209,184 regular expression results per runtime against
xmlchars 2.2.0. The saxes checks split input at every UTF-16 code unit and
cover XML 1.0 and 1.1 references, names with and without namespace processing
and malformed documents. jsdom also parses a standalone SVG.

In an isolated site copy at `4b7e9ecd`, 157 existing tests passed with
the original packages and with packed vxmlchars. The parchment room tests
ran in a separate process because the shared test window had a read-only
matchMedia property after other suites ran, including on the baseline.
A trace recorded no XML calls in these tests. A separate check used the
site's VLX parchment renderer to produce six formulas in two display modes.
Parsing and serializing them exercised the real XML paths and preserved
42 SVG outlines and the baseline serialization digest.

```sh
node scripts/testing-library-conformance/xmlchars-contract.cjs
bun scripts/testing-library-conformance/xmlchars-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vxmlchars scripts/testing-library-conformance/xmlchars-contract.cjs
```

## XML serialization

The [contract](xmlserializer-contract.cjs) compares 2,340 outputs on
each runtime against w3c-xmlserializer 5.0.0, covering XML, SVG, XHTML,
MathML, fragments, comments, processing instructions and VLX formulas.
Five malformed cases exercise strict failure and permissive output.
The contract also reproduces two upstream differences. A generated prefix
can duplicate an existing namespace declaration, and a NUL in an attribute
survives strict mode. The replacement reserves declared prefixes and
checks strict attribute text. Separate unit tests include 20,000 nested
elements.

The [site sample](#xml-characters) also passed with both packed packages
installed together. A separate test passed the actual parchment renderer's
XML through DOMParser, XMLSerializer and the strict outerHTML getter. All
12 formula outputs had the same combined serialization digest as the
baseline. Reparsed roots compared equal with isEqualNode. This check
exercises a jsdom conversion of the generated SVG. The site normally
hands that SVG to the browser as a Blob.

```sh
node scripts/testing-library-conformance/xmlserializer-contract.cjs
bun scripts/testing-library-conformance/xmlserializer-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vw3c-xmlserializer scripts/testing-library-conformance/xmlserializer-contract.cjs
```

The [serializer measurements](../../packages/vw3c-xmlserializer/bench/results)
time three already-parsed formula trees and one end-to-end jsdom parse
and serialization. The isolated writes took 69–73% less time on Node
and 53–74% less on Bun. The round trip did not separate from control
variation on either runtime. These measurements exclude browser image
decoding and painting.

## XML events

Compare saxes 6.0.0 and vsaxes across 375 splits and one-unit writes, then use the actual jsdom XML reader for fragments, doctypes, rejection and 12 VLX SVG round trips with 42 paths. The isolated Node parser took about twice as long on these inputs. The DOMParser comparisons were inconclusive on both runtimes.

```sh
node scripts/testing-library-conformance/saxes-contract.cjs
bun scripts/testing-library-conformance/saxes-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vsaxes scripts/testing-library-conformance/saxes-contract.cjs
```

## Character references

Compare all 2,231 WHATWG keys, ambiguous prefixes, split input, numeric error callbacks and XML versus HTML behavior against entities 9. Bundle parse5 with each implementation to check DOM serialization and diagnostic codes. The older parse5 8.0 caller uses the EntityDecoder selector interface. Its entities 6 serializer left angle brackets literal in attributes.

```sh
node scripts/testing-library-conformance/entities-contract.cjs
bun scripts/testing-library-conformance/entities-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs ventities scripts/testing-library-conformance/entities-contract.cjs
```

## requires-port

VentiMath loads MSW for retained demo pages. Its bundled tough-cookie dependency uses url-parse to read request URLs. Compare 34,056 scheme, suffix and port combinations and reload url-parse with each implementation to normalize default ports, IPv6 and custom ports. A bundled MSW distribution needs a rebuild for these changes to apply.

```sh
node scripts/testing-library-conformance/requires-port-contract.cjs
bun scripts/testing-library-conformance/requires-port-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vrequires-port scripts/testing-library-conformance/requires-port-contract.cjs
```

## querystringify

The MSW demo handlers use a bundled tough-cookie build whose URL parser depends on querystringify. Compare 2,197 query triples and 45 formatter combinations. Run parsing and reserialization through url-parse 1.5.10 with each dependency. The bundled cookie caller must be rebuilt before app adoption.

```sh
node scripts/testing-library-conformance/querystringify-contract.cjs
bun scripts/testing-library-conformance/querystringify-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vquerystringify scripts/testing-library-conformance/querystringify-contract.cjs
```

## universalify

Capacitor uses fs-extra and jsonfile for project files. MSW also carries the older adapter under tough-cookie. Compare receiver state, names and callback payloads with 2.0.1 and 0.2.0. Substitute the adapter under jsonfile for an actual write, promise and callback reads and a missing file.

```sh
node scripts/testing-library-conformance/universalify-contract.cjs
bun scripts/testing-library-conformance/universalify-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vuniversalify scripts/testing-library-conformance/universalify-contract.cjs
```

## set-cookie-parser

VentiMath uses react-router 7.5.2. Its response header merger calls splitCookiesString on a parent header before adding missing cookies to a child response. Compare 324 folded header combinations with 2.7.2. Exercise the application router merge pattern with native Headers and a duplicate child value. The general cookie parsing API is outside scope.

```sh
node scripts/testing-library-conformance/set-cookie-parser-contract.cjs
bun scripts/testing-library-conformance/set-cookie-parser-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vset-cookie-parser scripts/testing-library-conformance/set-cookie-parser-contract.cjs
```

## is-node-process

MSW 2.7.5 consults isNodeProcess during worker setup, cookie storage and delay selection. VentiMath starts its demo worker lazily. Compare local and simulated browser, worker and server environments against 1.2.0. Bundle the ESM predicate in browser mode and verify the setupWorker guard allows a page with no process global.

```sh
node scripts/testing-library-conformance/is-node-process-contract.cjs
bun scripts/testing-library-conformance/is-node-process-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vis-node-process scripts/testing-library-conformance/is-node-process-contract.cjs
```

## open-draft-until

MSW uses until for request lookup and deferred browser requests. Its interceptors also use it to settle request listeners. Compare fulfilled, rejected and synchronously thrown values, including falsy reasons. Check the order of a simulated deferred request before and after worker readiness.

```sh
node scripts/testing-library-conformance/open-draft-until-contract.cjs
bun scripts/testing-library-conformance/open-draft-until-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vopen-draft-until scripts/testing-library-conformance/open-draft-until-contract.cjs
```

## outvariant

MSW and its interceptors use invariant for handler setup and request checks. Their diagnostics format strings with positional arguments. Compare 70 format and argument combinations, invariant failures and TypeError selection against outvariant 1.4.3.

```sh
node scripts/testing-library-conformance/outvariant-contract.cjs
bun scripts/testing-library-conformance/outvariant-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs voutvariant scripts/testing-library-conformance/outvariant-contract.cjs
```

## strict-event-emitter

MSW setup forwards request events to a public emitter. The browser interceptors register listeners, use once, inspect counts and remove handlers during cleanup. Compare 200 mock request lifecycles, including event forwarding, prepend, once and cleanup. Pin the upstream empty-name clearing behavior separately. Last-listener removal also drops the unused key.

```sh
node scripts/testing-library-conformance/strict-event-emitter-contract.cjs
bun scripts/testing-library-conformance/strict-event-emitter-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vstrict-event-emitter scripts/testing-library-conformance/strict-event-emitter-contract.cjs
```

## open-draft-deferred-promise

MSW and its interceptors expose a deferred response and race an abort signal against the request listener. The controller reads state and rejectionReason. Compare response and abort races with 2.2.0. Reproduce a late rejection overwriting the reported reason upstream. Check nested thenables, self-resolution and duplicate rejection separately.

```sh
node scripts/testing-library-conformance/open-draft-deferred-promise-contract.cjs
bun scripts/testing-library-conformance/open-draft-deferred-promise-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vopen-draft-deferred-promise scripts/testing-library-conformance/open-draft-deferred-promise-contract.cjs
```

## headers-polyfill

MSW 2.7.5 reads Content-Disposition and Content-Type from multipart sections and calls Headers.prototype.getSetCookie on a response header bag. Compare 18 multipart sections and four borrowed cookie getter cases against 4.0.3. Test compact fields and invalid names independently.

```sh
node scripts/testing-library-conformance/headers-polyfill-contract.cjs
bun scripts/testing-library-conformance/headers-polyfill-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vheaders-polyfill scripts/testing-library-conformance/headers-polyfill-contract.cjs
```

## punycode

The site test DOM uses whatwg-url. Its tr46 processor calls the npm punycode label codec before and after its own domain mapping and validation. Compare 4,096 generated labels against npm punycode 2.3.1. Load tr46 with each codec for domain mapping, including invalid input, and verify that it actually calls the replacement.

```sh
node scripts/testing-library-conformance/punycode-contract.cjs
bun scripts/testing-library-conformance/punycode-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vpunycode scripts/testing-library-conformance/punycode-contract.cjs
```

## lz-string

VentiMath uses Testing Library for site tests. The screen.logTestingPlaygroundURL helper compresses unindented element markup for a shareable diagnostic link. Verify 605 examples against the 1.5.0 encoder and decoder and reload Testing Library screen to compare its complete URL offline.

```sh
node scripts/testing-library-conformance/lz-string-contract.cjs
bun scripts/testing-library-conformance/lz-string-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vlz-string scripts/testing-library-conformance/lz-string-contract.cjs
```

## path-exists

The site installs find-up 4 through yargs. The Astryx toolchain also reaches locate-path 3 through Babel register, find-cache-dir and pkg-dir. Compare 4.0.0 and 3.0.0 on files, directories, missing parents and a symlink before removal and after restoration. Check synchronous discovery order and async results.

```sh
node scripts/testing-library-conformance/path-exists-contract.cjs
bun scripts/testing-library-conformance/path-exists-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vpath-exists scripts/testing-library-conformance/path-exists-contract.cjs
```

## p-try

The site toolchain uses p-limit 2.3.0 via p-locate when locating package files. The queue passes each operation and its arguments directly to p-try. Run the unchanged p-limit 2.3.0 queue with both implementations. Verify 64 invocations, the concurrency ceiling of two, failures, scheduling order and final queue state.

```sh
node scripts/testing-library-conformance/p-try-contract.cjs
bun scripts/testing-library-conformance/p-try-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vp-try scripts/testing-library-conformance/p-try-contract.cjs
```

## is-number

VentiMath uses the Astryx CLI. Its jscodeshift dependency reaches to-regex-range through micromatch, braces and fill-range. Compare 9,009 generated numeric and textual values plus nonfinite and nonprimitive edge cases. Substitute the predicate into to-regex-range and verify accepted endpoints and invalid input.

```sh
node scripts/testing-library-conformance/is-number-contract.cjs
bun scripts/testing-library-conformance/is-number-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vis-number scripts/testing-library-conformance/is-number-contract.cjs
```

## to-regex-range

Astryx uses jscodeshift. Its micromatch dependency reaches to-regex-range via braces and fill-range, including unwrapped patterns for larger glob expressions. Check membership for signed, descending and zero-padded ranges with 5.0.1. Install the replacement under fill-range and exercise its unwrapped numeric branch.

```sh
node scripts/testing-library-conformance/to-regex-range-contract.cjs
bun scripts/testing-library-conformance/to-regex-range-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vto-regex-range scripts/testing-library-conformance/to-regex-range-contract.cjs
```

## has-flag

Sass Embedded 2.3.0 reads the compiler alertColor default from supports-color 8.1.1. VPM checks that path with vsupports-color and vhas-flag. Compare 4,860 argument combinations, then reload supports-color 8.1.1 for each of 15 flags against both implementations. Reuse the pinned debug fixture for the controls.

```sh
node scripts/testing-library-conformance/has-flag-contract.cjs
bun scripts/testing-library-conformance/has-flag-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vhas-flag scripts/testing-library-conformance/has-flag-contract.cjs
```

## isobject

The Astryx CLI includes jscodeshift and Babel register. Their clone-deep dependency uses is-plain-object, which first checks candidates with isobject. Check primitive, null-prototype, collection and tagged inputs against 3.0.1. Reload is-plain-object 2.0.4 with both predicates and compare all 24 decisions.

```sh
node scripts/testing-library-conformance/isobject-contract.cjs
bun scripts/testing-library-conformance/isobject-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs visobject scripts/testing-library-conformance/isobject-contract.cjs
```

## CSS tokenization

The two control installations keep each version of the tokenizer with the corresponding CSS calculation and color packages. Combining a 4.0.0 tokenizer with the newer calculation library changes array stringification and can corrupt calc() output.

The contract compares 35,000 generated inputs to 4.0.3 and the application's 4.0.0. There are 1,722 differences against the older control on inputs with supplementary characters. Each must match the current release and the older control must agree when a BMP character is substituted. Additional cases cover error spans, mutations and token predicates.

In fresh processes the fixture bundles the CSS color engine with the tokenizer and parser as external modules. Counted calls verify that jsdom actually runs the candidate. The 25 observations cover the chart palette's computed custom property pattern, color conversions and sizing expressions. This uses synthetic styles without loading a private application checkout.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/css-app ci --ignore-scripts
node scripts/testing-library-conformance/css-tokenizer-contract.cjs
bun scripts/testing-library-conformance/css-tokenizer-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcsstools-css-tokenizer scripts/testing-library-conformance/css-tokenizer-contract.cjs
```

## CSS component values

Exercise both VPM packages in jsdom and compare each CSS dependency set with its own controls. The fixture checks 25 values in each set and requires observed calls to the candidate parser and tokenizer from jsdom.

A separate test passes the same tokens through three parsers. It compares node shapes, source positions, traversal, comma grouping and single-value errors on 1,800 generated expressions. It checks 4.0.0’s dropped trailing group explicitly and reproduces the incomplete block failure on both controls. Package tests also exercise nested replacements, deletion during traversal and 12,000 levels of nesting.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/css-app ci --ignore-scripts
node scripts/testing-library-conformance/css-parser-contract.cjs
bun scripts/testing-library-conformance/css-parser-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcsstools-css-parser-algorithms scripts/testing-library-conformance/css-parser-contract.cjs
```

## CSS calculations

Run the CSS tokenizer, component parser and calculation package together through jsdom. Each control uses its matching color stack. The comparison covers 940 expressions in default and canonical units, component-list round trips and 25 style and color observations per stack. The CLI also checks the escaped dimension regression with both reference versions.

An additional local check on application revision `9db99d16` extracted 236 distinct single-line math expressions from CSS, TS and TSX files. Both reference versions and VPM produced the same results in both unit modes on Node and Bun. This sample excludes template interpolation and multiline expressions. Application sources are outside this public fixture.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/css-app ci --ignore-scripts
node scripts/testing-library-conformance/css-calc-contract.cjs
bun scripts/testing-library-conformance/css-calc-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcsstools-css-calc scripts/testing-library-conformance/css-calc-contract.cjs
```

## CSS color conversions

The caller probe compares 41 observations per reference stack, first substituting only the color helpers and then all four VPM CSS packages together. The jsdom style cases exercise the CSS engine but can bypass the color helpers. Additional relative-color requests go directly through the unchanged color engine and its CSS color parser. The fixture counts conversions separately and fails if that path goes unused.

On each runtime the numerical check covers 512 deterministic inputs per function, the 148 named colors and both reference surfaces. It checks all 74 exports of 6.1.3 and the 47 exports of 6.0.2. Absolute numeric tolerance is 1e-7. The older ray mapper differs on 183 of 512 inputs. The contract counts those differences and requires agreement with 6.1.3. Unit tests also cover near-black colors, achromatic hue, triplets with out-of-range channels and a frozen palette.

A local check at application revision `9db99d16` sampled 1,479 distinct three- and six-digit hex strings from CSS, TS and TSX source. The largest absolute difference from either reference was below 1e-13 across XYZ D50, OKLab, the sRGB round trip and contrast against white on Node and Bun. The sample can include non-color strings. No application source is included here.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/css-app ci --ignore-scripts
node scripts/testing-library-conformance/color-helpers-contract.cjs
bun scripts/testing-library-conformance/color-helpers-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcsstools-color-helpers scripts/testing-library-conformance/color-helpers-contract.cjs
```

## CSS color parsing

Both controls use their own matching tokenizer and component parser. The checks cover 1,064 inputs and 529 RGB serializations per stack, plus gamut checks against the current release. Relative color requests exercise the new parser under the unchanged CSS color engine. The fixture separately counts calls from jsdom and from direct color requests. The archive check runs with only local VPM packages installed in each consumer.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/css-app ci --ignore-scripts
node scripts/testing-library-conformance/color-parser-contract.cjs
bun scripts/testing-library-conformance/color-parser-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcsstools-css-color-parser scripts/testing-library-conformance/color-parser-contract.cjs
```

## CSS style resolution

The comparison loads cssstyle and jsdom in fresh processes, replacing the engine at the module boundary. It checks 34 DOM observations and requires nonzero calls to resolve, cssCalc, splitValue and resolveGradient. The direct checks cover 1,036 color values and five gradients against 4.1.2 and 8.1.0. For 24 alpha values the current control emits extra floating-point digits. The test requires numeric agreement within 1e-14 and an exact round trip to the source alpha byte. All specified colors in this corpus match 4.1.2 exactly.

At application revision `804cb195` a separate local test substituted VPM before loading jsdom. All eight calendar-view tests and 19 interactive-content tests passed. A source scan also compared 1,903 distinct hex strings and single-line color and gradient expressions with 4.1.2 on both runtimes. It excluded interpolated expressions and can include inactive values. The public contract uses synthetic cases and contains no application sources.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/css-app ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/css-current ci --ignore-scripts
node scripts/testing-library-conformance/css-color-contract.cjs
bun scripts/testing-library-conformance/css-color-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vasamuzakjp-css-color scripts/testing-library-conformance/css-color-contract.cjs
```

## CSS syntax patches

The two reference forks use @csstools/css-syntax-patches-for-csstree 1.1.0 and 1.1.17 with CSS Tree 3.2.1. Fresh processes exercise the actual cssstyle and jsdom modules. They compare 177 lexer decisions, corresponding inline declarations and six computed values. Checks include rejected values and features missing from the unpatched host.

A local run against the caller revision recorded in PROVENANCE.json passed 27 calendar and content tests. All 411 distinct lexer observations agreed. Including declarations parsed from site stylesheets gave 1,843 distinct property/value inputs with the same acceptance decisions. These site checks require the private checkout and are separate from CI.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/css-grammar ci --ignore-scripts
node scripts/testing-library-conformance/syntax-patches-contract.cjs
bun scripts/testing-library-conformance/syntax-patches-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcsstools-css-syntax-patches-for-csstree scripts/testing-library-conformance/syntax-patches-contract.cjs
```

## CSS grammar data

VentiMath uses CSS Tree in its jsdom test environment. The comparison runs the same 177 valid and invalid declarations through fresh processes with mdn-data 2.27.1, 2.39.0 and VPM, checking inline and computed styles as well as lexer results. Each fork checks for missing grammar references. Tests cover grid layout, anchors, table captions, motion values, gradients and font descriptors. In the workspace, the VPM syntax patch is exercised together with these tables. The independent archive checks use the upstream patch controls.

An isolated copy of the site at the revision in PROVENANCE.json passed 67 tests in nine files with both substitutions. A separate replay of 2,201 distinct property/value inputs from those runs and the site stylesheets found no differences in CSS Tree acceptance. That corpus stays in the private workspace. The isolated benchmark decodes only the three input files, then separately measures fork setup and warm lexer work.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/css-grammar ci --ignore-scripts
node scripts/testing-library-conformance/mdn-data-contract.cjs
bun scripts/testing-library-conformance/mdn-data-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vmdn-data scripts/testing-library-conformance/mdn-data-contract.cjs
```

## CSS parsing and matching

The reference is css-tree 3.2.1. Tests compare trees and serialization for selectors, values, rules and raw declaration lists. Fresh jsdom processes substitute the parser under cssstyle and DOM Selector. Both syntax patch versions run the 177 declaration checks.

A private replay from nine VentiMath test files and site stylesheets matched 293 selectors and 1,404 values in tree shape and serialization. The base matcher and the app and VPM forks matched their respective CSS Tree decisions for all 2,201 property/value inputs. The public checks use synthetic cases.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/css-grammar ci --ignore-scripts
node scripts/testing-library-conformance/css-tree-contract.cjs
bun scripts/testing-library-conformance/css-tree-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcss-tree scripts/testing-library-conformance/css-tree-contract.cjs
```

## CSS declarations

The contract checks 177 declarations and six computed values in separate jsdom processes using the installed cssstyle 5.3.7, a pinned 6.2.0 and the two VPM packages together. It also compares nine callback and index snapshots, exercises live DOM mutations and checks that unresolved color variables keep their priority. The app and current controls disagree on zero gaps and negative grid lines. The tests pin both decisions.

In a private Bun replay of VentiMath revision 804cb195, 180 tests across 24 files passed with both packages substituted. The selector sample grew to 327 matching trees and serializations. Replaying 2,627 observed style writes individually against 6.2.0 gave identical property values. Seven border-color writes differed in priority and serialized text because VPM kept !important on var() values. The public tests use synthetic equivalents.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/css-grammar ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/cssstyle-current ci --ignore-scripts
node scripts/testing-library-conformance/cssstyle-contract.cjs
bun scripts/testing-library-conformance/cssstyle-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcssstyle scripts/testing-library-conformance/cssstyle-contract.cjs
```

## Stylesheet rules

The controls pin @acemir/cssom 0.9.31 and 0.10.1. Thirteen fixtures compare rule types, text, order and ownership. They cover the newer spacing after media and supports feature colons. Eighty additional fixtures use 0.10.1 with its declaration hook set to vcssstyle. A jsdom check exercises computed color, rule mutation and style element removal.

In a private replay at VentiMath revision 804cb195 all 721 distinct sheet and rule inputs serialized identically with the same declaration engine on both sides. The installed 0.9.31 pair matched 554 byte for byte. All 922 rules had matching structure and selector text. Differences include declaration aliases, zero dimensions, shorthand expansion, priority and order. The benchmark uses the unmodified 0.10.1 control with the installed cssstyle dependency.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/cssom ci --ignore-scripts
node scripts/testing-library-conformance/cssom-contract.cjs
bun scripts/testing-library-conformance/cssom-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vacemir-cssom scripts/testing-library-conformance/cssom-contract.cjs
```

## DOM selector matching

The public contract compares match, closest, first and select with @asamuzakjp/nwsapi 2.3.9 across 173 selectors, 25 elements and two query roots. It also checks DOM Selector calls from jsdom, detached fragments, stylesheet matching and changes after a cached selector runs.

A private replay at VentiMath revision 804cb195 used vcss-tree, vcssstyle, vacemir-cssom and vasamuzakjp-nwsapi together. All 180 tests across 24 files passed. A comparison wrapper called both selector engines on the same nodes. The run saw 502,580 match, 904 select and 65 closest calls. There were no exceptions or mismatches in results, element identity or result order. Only counts and synthetic fixtures are recorded here.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
node scripts/testing-library-conformance/nwsapi-contract.cjs
bun scripts/testing-library-conformance/nwsapi-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vasamuzakjp-nwsapi scripts/testing-library-conformance/nwsapi-contract.cjs
```

## Paragraph direction

The contract compares 1,452 paragraph results per control (bidi-js 1.0.3 and
1.1.0), checks two supplementary-character corrections, then substitutes the
package for the direction service inside jsdom. It exercises HTML text,
a bidirectional isolate and a form control. See the [Unicode verification
instructions](../../packages/vbidi-js#direction-data) for the separate data check.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/selector-current ci --ignore-scripts
node scripts/testing-library-conformance/bidi-contract.cjs
bun scripts/testing-library-conformance/bidi-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vbidi-js scripts/testing-library-conformance/bidi-contract.cjs
```

## DOM selector queries

The fixture exercises the selector operations jsdom uses. Two reference
versions (6.8.1 and 10.0.10) give 4,628 selector and element comparisons.
Checks include ordered queries, nearest ancestors and the distinction between
a pseudo-element style rule and a DOM query. A separate process substitutes
the VPM implementation before loading jsdom and checks all six entry points.

A local application run at `804cb195` compared both engines on the same live
nodes with VPM CSS parsing, declarations and rules. Across 348 tests in 32
files, 980 distinct selectors produced 2,030,349 calls excluding mutation
notifications. Match decisions, pseudo-element names, selected element
identity and order, and thrown error names agreed. Missing and null
pseudo-elements both mean no pseudo-element. This comparison omits the
diagnostic syntax trees. Private test inputs are excluded from the fixture.

```sh
npm --prefix scripts/testing-library-conformance/selector-current ci --ignore-scripts
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
node scripts/testing-library-conformance/dom-selector-contract.cjs
bun scripts/testing-library-conformance/dom-selector-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vasamuzakjp-dom-selector scripts/testing-library-conformance/dom-selector-contract.cjs
```

## Byte decoding

The two jsdom encoding paths are checked against @exodus/bytes 1.15.0
and 1.16.0. All 228 labels are checked in canonical and whitespace-padded
mixed-case forms. The suite also checks 3,584 byte cases and exercises
document decoding and FileReader through the installed jsdom consumer.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/encoding-current ci --ignore-scripts
node scripts/testing-library-conformance/bytes-contract.cjs
bun scripts/testing-library-conformance/bytes-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vexodus-bytes scripts/testing-library-conformance/bytes-contract.cjs
```

## HTML encoding detection

Both reference versions agree with VPM on 1,933 shared inputs. The test
also compares 5,400 generated combinations against 7.0.0 and guards four
version differences. Four binary jsdom documents exercise the paired packages.

In a temporary checkout at `19b3f70f`, 86 tests in eight files passed with
the pair installed. The normal app harness creates jsdom documents from
strings and does not need a byte prescan. A second pass gave jsdom the same
markup as UTF-8 bytes. All 86 tests passed, with 17 prescans and 17 decodes.
The sample includes calendar, notes, homework, writeups, problem statements
and print previews.

```sh
npm --prefix scripts/testing-library-conformance/encoding-current ci --ignore-scripts
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
node scripts/testing-library-conformance/html-encoding-sniffer-contract.cjs
bun scripts/testing-library-conformance/html-encoding-sniffer-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vhtml-encoding-sniffer scripts/testing-library-conformance/html-encoding-sniffer-contract.cjs
```

## URL records

The contract compares 640 inputs per reference against whatwg-url 15.1.0
and 17.3.2. Checks cover independent records, empty delimiters, origins, host
formats, path and component updates, percent escapes and both window
installers. A jsdom scene mutates a hyperlink and pushes a history entry.

In a temporary VentiMath checkout at `19b3f70f`, 103 tests across 11 files
passed with the reference and with VPM. Both runs used 20 window installations,
3,701 URL parses and 3,556 host serializations. No app changes are required for
the local substitution.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/url-current ci --ignore-scripts
node scripts/testing-library-conformance/whatwg-url-contract.cjs
bun scripts/testing-library-conformance/whatwg-url-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vwhatwg-url scripts/testing-library-conformance/whatwg-url-contract.cjs
```

## Data URLs

Compare media types, body bytes and null results with data-urls 6.0.1 and
8.0.0. Check the same inputs through VPM URL records. Install both VPM
parsers before loading jsdom and verify its resource loader receives image
bytes through the record entry and its XMLHttpRequest reads a UTF-8 payload
through the string entry. These synthetic cases exercise paths the sampled
site tests did not hit.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/url-current ci --ignore-scripts
node scripts/testing-library-conformance/data-urls-contract.cjs
bun scripts/testing-library-conformance/data-urls-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vdata-urls scripts/testing-library-conformance/data-urls-contract.cjs
```

## Cookie hostnames

Compare the five stages used by domain helpers across seven suffixes,
plain hosts, absolute and protocol-relative links, IPs and invalid labels,
with private rules both enabled and disabled. Reuse a mutable record in
the unit tests. Compare the common suffix shortcut with 7.6.10 and record
the older empty-input difference explicitly. Benchmarks use a fixed lookup
callback to separate host parsing from suffix data.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/domain-app ci --ignore-scripts
node scripts/testing-library-conformance/tldts-core-contract.cjs
bun scripts/testing-library-conformance/tldts-core-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vtldts-core scripts/testing-library-conformance/tldts-core-contract.cjs
```

## Cookie domains

Check every ICANN and private rule against tldts 7.6.10 with private
matching enabled and disabled. Of 63,792 probes, 63,726 match and 66
test explicit differences in the private data. Check 527 alternate Unicode
and mixed spellings. Compare stable domain fields
with both 7.0.25 and 7.6.10. Install vtldts under the unchanged jsdom
cookie jar and verify host-only cookies, shared domains and rejected
public suffixes. The raw suffix snapshot is only needed to regenerate the
data file.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/domain-app ci --ignore-scripts
node scripts/testing-library-conformance/tldts-contract.cjs
bun scripts/testing-library-conformance/tldts-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vtldts scripts/testing-library-conformance/tldts-contract.cjs
```

## Cookie jars

Compare 2,496 header reads during writes, replacement and expiration
against tough-cookie 6.0.1 and 6.1.1. Verify two-way JSON snapshots and
the newer Secure write policy separately. Substitute the jar before
loading jsdom and check document and HTTP access. The benchmark times
jar setup, document operations, a domain write, an HTTP header and a
snapshot round trip in separate processes.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/domain-app ci --ignore-scripts
node scripts/testing-library-conformance/tough-cookie-contract.cjs
bun scripts/testing-library-conformance/tough-cookie-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vtough-cookie scripts/testing-library-conformance/tough-cookie-contract.cjs
```

## React test queries

Compare element identities, order, empty results and ambiguous matches
with DOM Testing Library 10.4.1 and 10.4.2. Check the 17 event methods in
the app sample against both controls. Exercise controlled input edits,
wrapper hooks, mutation retries, removal, separate windows and a browser
bundle. The VPM package loads only its two VPM runtime dependencies.
Archive checks compile the browser declarations with DOM types in both
TypeScript resolution modes. The benchmark uses a 12-row practice list
and compares against 10.4.2.

For the December 23 application check, select the test files that import
DOM or React Testing Library at the app revision in PROVENANCE.json.
Run each file in its own Bun process using the normal test setup. Compare
the installed baseline with a preload that supplies vtough-cookie before
jsdom and vtesting-library-dom before the unchanged React adapter. Count
adapter configuration and bound queries to check the substitution. Both
the baseline and final comparison passed 2,130 tests in 223 files. This
covers the selected test files only. The application has no dependency
change from this check.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts
npm --prefix scripts/testing-library-conformance/dom-control ci --ignore-scripts
node scripts/testing-library-conformance/testing-library-dom-contract.cjs
bun scripts/testing-library-conformance/testing-library-dom-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vtesting-library-dom scripts/testing-library-conformance/testing-library-dom-contract.cjs
```

## Mock request logging

VentiMath at `19b3f70f` sets up MSW 2.7.5 in its mock adapter. Its
@mswjs/interceptors 0.37.6 browser build uses this logger. The comparison
bundles the original BatchInterceptor and FetchInterceptor and serves a
synthetic response in an isolated environment. It compares diagnostics
and checks that disposal restores fetch. The 96 logging cases cover output
channels, nested names, completion callbacks, level filters and quiet
paths in browser and Node environments. A separate regression checks
that the VPM version suppresses disabled debug output.

```sh
npm --prefix scripts/testing-library-conformance/logger-control ci --ignore-scripts --no-audit --no-fund
node scripts/testing-library-conformance/open-draft-logger-contract.cjs
bun scripts/testing-library-conformance/open-draft-logger-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vopen-draft-logger scripts/testing-library-conformance/open-draft-logger-contract.cjs
```

[Package](../../packages/vopen-draft-logger) · [Measurements](../../packages/vopen-draft-logger/bench/results)

## React component tests

At `19b3f70f`, the 223 site test files importing @testing-library/react
passed all 2,130 tests with the installed 16.3.2 and again with both VPM
adapters. The isolated comparison used React 19.3.1, jsdom 27.4 and Bun
1.4.4, one file per process with three running at a time. A temporary
import mapping counted 1,962 render calls and 254 renderHook calls.
The site also type-checked with the VPM declarations. This was a local
consumer comparison. No application dependencies were changed.

The committed fixture compares 16.3.2 and 16.3.3 with VPM under Node and
Bun. It covers controlled edits, focus and pointer events, query binding,
hook updates, effects, hydration, async queries and strict mode. Additional
checks exercise stale handles, ownership, exception cleanup and overlapping
waits. The benchmarks compare the installed 16.3.2 to the VPM stack in
separate processes with the same React, React DOM and jsdom versions.

```sh
npm --prefix scripts/testing-library-conformance/react-control ci --ignore-scripts --no-audit --no-fund
node scripts/testing-library-conformance/testing-library-react-contract.cjs
bun scripts/testing-library-conformance/testing-library-react-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vtesting-library-react scripts/testing-library-conformance/testing-library-react-contract.cjs
```

[Package](../../packages/vtesting-library-react) · [Measurements](../../packages/vtesting-library-react/bench/results)

### Combined React release

Install the comparison controls for the root of this directory, dom-control,
react-control and [accessibility API](../dom-accessibility-api-conformance).
From the VPM root, using Bun 1.4.4, reproduce the release from its source
commit in a fresh directory.

```sh
ref=c86c226eea48313bbda6f1a5865eee5a95cf1a34
out=$(mktemp -d)
node scripts/pack-app-release.cjs --ref "$ref" --family vtesting-library-react --tag vtesting-library-react-16.3.3 --out "$out"
node scripts/check-app-release.cjs "$out"
node scripts/check-app-release.cjs "$out" --published
```

Before publication the npm check uses local overrides. Bun installs the
two independent helpers and the React peers, then the checker extracts
the two archives containing future URLs. After publication both managers
install only the [consumer pin](../../docs/INSTALLATION.md#react-component-and-hook-tests)
plus the React peers and type fixtures. The check hashes the fresh install,
removes node_modules inside the scratch directory, restores from the locked
dependency graph and checks the hashes again. It verifies that callers see
the same React, React DOM and DOM adapter instances. All four packages run
their own installed tests and type checks. The Chrome probes cover names,
generated text and role lookups with the installed accessibility helpers.

## jsdom HTML and WebSocket clients

The application uses jsdom 27.4.0. The [HTML comparison](parse5-contract.cjs) checks document and fragment structures, namespace and text handling, serialization, and dispatch to all four parser entry points through the real jsdom adapter. The [WebSocket comparison](ws-contract.cjs) uses a [local Node peer](ws-peer.cjs) for both runtimes. It checks the window's origin, cookies in both directions, protocol selection, text, binary, TLS, message limits and clean shutdown.

```sh
node scripts/testing-library-conformance/leaf-archives.cjs vparse5 scripts/testing-library-conformance/parse5-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vws scripts/testing-library-conformance/ws-contract.cjs
```

A separate VentiMath check used Bun 1.5.0 with the existing test runner and a temporary preload. The preload substituted the VPM parser and WebSocket modules before the browser setup. Each browser process checked that the parser was called and the client module resolved to VPM. All 557 test files passed, including 460 that used browser setup. The socket traffic above is synthetic. This result exercises two dependency substitutions and keeps jsdom itself installed. It does not establish complete HTML or WebSocket API coverage.

## Test windows

The browser preload needs a document before React DOM loads. The window
comparison uses the same form with jsdom 27.4.0 and vjsdom. It checks HTML
and SVG, tree moves, live and static collections, accessible form labels,
selection, focus, event order, styles, observer records, print windows and
storage. A React 19.3.1 render then exercises controlled text fields, a
checkbox activated through its label and retained focus during a rerender.
The handwriting caller expects synthetic pen input to fall back when capture
fails. The reference has no capture method in 27.4.0. In 31.3.0 it throws
`NotFoundError` on that input. The contract checks the fallback on both.

Install this fixture and its `react-control` subdirectory with
`npm ci --ignore-scripts`. From the workspace root run

```sh
node --test packages/vjsdom/test/*.test.cjs
bun test packages/vjsdom/test/*.test.cjs
node scripts/testing-library-conformance/window-contract.cjs
bun scripts/testing-library-conformance/window-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vjsdom scripts/testing-library-conformance/window-contract.cjs
```

The default reference is the pinned app version. For the additional current
reference comparison, set `VPM_JSDOM_REFERENCE` to the absolute directory
of a separate jsdom 31.3.0 install. The [Node and Bun benchmarks](../../packages/vjsdom/bench/results)
use the app version. The complete application test timings are a separate
measurement.

The current candidate comprises 19 packages including `vcss-escape`.
The preload should install `dom.window.CSS` alongside the document for
components that read the global directly. In a 151-file Bun 1.5.0 application
comparison this configuration reduced failures from 95 to 12. The remaining
12 cases also failed with jsdom 27.4.0 and upstream React Testing Library.
The escaped title benchmark uses css.escape for the reference DOM. The
axis benchmark supplies explicit direction and writing mode to both windows.

The original application comparison installed vjsdom and its 17 VPM dependencies
from local archives. A temporary test preload checked the bundled constructor
before substituting it for jsdom. All 557 frontend files passed with each
library on Bun 1.5.0, with the same 460 files receiving browser setup. The
sets of application lines instrumented and hit were identical. This includes
the handwriting fallback above. Timing and coverage should be checked again
in the consumer once it imports the published package directly.
