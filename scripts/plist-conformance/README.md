# Property list comparisons

Run `npm ci --ignore-scripts --prefix scripts/plist-conformance` and
`npm ci --ignore-scripts --prefix scripts/testing-library-conformance` from the
workspace root. The second fixture supplies esbuild for the modern ESM control.
All XML records are synthetic. Only the dependency under comparison changes.

## XML reader

Run `scripts/plist-conformance/parser.cjs` with Node and Bun. The pinned plist
3.1.0 reader uses @xmldom/xmldom 0.8.11. The second control uses plist 6.0.2
and 0.9.12. Each reads 133 lists, including dates, buffers, UTF-8 strings,
arrays, dictionaries, mixed content and the optional debug setting. The
suite also compares the projections of 126 trees and records two cases
where the older dependency accepts malformed input.

## XML writer

Run `scripts/plist-conformance/builder.cjs` with Node and Bun. Each plist
caller writes 128 lists in four formats. Check byte equality with
xmlbuilder 15.1.1 and compare the values read back with both XML
dependencies replaced. Empty data, empty strings, Unicode, invalid
character replacement and the debug key exercise the two callers'
formatting choices. The separate xml2js 0.6.2 control uses its own
xmlbuilder 11.0.1. Its 84 outputs cover headless plugin fragments,
namespaced attributes, repeated children, CDATA and document headers.

Run `node scripts/testing-library-conformance/leaf-archives.cjs vxmlbuilder scripts/plist-conformance/builder.cjs vxmldom`
to repeat the checks against locally packed dependencies in fresh installs.

## Apple property lists

Run `scripts/plist-conformance/plist.cjs` on Node and Bun. Two upstream
versions each read and write 129 cases in three formats, including
synthetic device payloads. Compare XML byte for byte and normalize the
6.0.2 Uint8Array result to Buffer before comparing values. Another 14
checks cover current output, including empty data, dates and large
integers. A debug setting is added once and retained on a second pass.
The suite also demonstrates 3.1.0 encoding neighboring bytes of a
subarray and rounding the largest unsigned 64-bit integer.

Use `node scripts/testing-library-conformance/leaf-archives.cjs vplist scripts/plist-conformance/plist.cjs`
for packed installs. The independent benchmark measures XML operations
against 3.1.0. It excludes device communication and filesystem access.
