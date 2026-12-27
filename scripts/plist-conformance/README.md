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
