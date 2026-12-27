# SAX comparisons for mobile configuration

Run `npm ci --ignore-scripts --prefix scripts/sax-conformance`, then
`scripts/sax-conformance/callers.cjs` with Node and Bun. The fixture
loads the original xml2js parser and elementtree SAX adapter. Only the
sax dependency changes. Installed controls resolve their own versions
(1.5.0 for xml2js and 1.1.4 for elementtree). Both consumers also run
against 2.0.1.

* Compare 54 manifest, plugin and configuration samples under four
  xml2js option sets with each control. Include ordered child nodes,
  trimming, namespace resolution and a separate chunked Promise check.
* Read the platform path, display name, API level and revision fields
  from 19 synthetic Android SDK metadata documents with each control.
* Compare 240 incremental traces across three versions, four chunk sizes
  and two namespace modes. Check the older parsers' duplicate-attribute
  behavior separately from successful inputs.

Run `node scripts/testing-library-conformance/leaf-archives.cjs vsax scripts/sax-conformance/callers.cjs`
to check packed installs. The benchmarks time the original caller paths
against the two installed SAX versions. No Android installation is needed.

## Capacitor XML

Run `scripts/sax-conformance/xml2js.cjs` on Node and Bun. Compare 59
synthetic XML inputs under eight read configurations, 827 writes and
63 Promise reads with xml2js 0.6.2. Include the synchronous callback
used by Capacitor, ordered child lists for Apple settings, Android
attributes and headless plugin fragments. Separate checks record
early success on malformed XML and inherited names in the control.

Use `node scripts/testing-library-conformance/leaf-archives.cjs vxml2js scripts/sax-conformance/xml2js.cjs`
for packed installs. The benchmark includes parser or builder creation
and excludes filesystem and device access.

## Android SDK metadata

Run `scripts/sax-conformance/elementtree.cjs` on Node and Bun. For each
of 175 synthetic documents, compare the element tree and native-run's
package path, name, API level and revision fields with elementtree 0.1.7.
The tests cover ten relative queries per document, including incomplete
versions, optional fields, repeated children, empty text, CDATA and
character references. Separate checks verify the differences for
duplicate and inherited attributes.

Use `node scripts/testing-library-conformance/leaf-archives.cjs velementtree scripts/sax-conformance/elementtree.cjs`
for packed installs. The benchmark times platform and build-tool reads
with field lookups, then isolates repeated lookups on an existing tree.
