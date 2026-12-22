# ventities

Character reference decoding for parse5, markdown-it and SVG text imports. Import `decodeHTML` or `decodeXML` from `ventities`. The `/decode` entry supplies the streaming callbacks for both parse5 8.0 and 8.1. The `/escape` entry escapes text and quoted attributes.

The reference table is a projection of the [WHATWG named references](https://html.spec.whatwg.org/entities.json), with the source checksum in [provenance](PROVENANCE.json). Named lookahead stops at 31 characters. Numeric input accumulates a scalar and a count. Both stay bounded across chunk boundaries.

The target is entities 9.0.0. Compared with 6.0.1, serialization also escapes angle brackets in attributes. HTML parsing restores the same characters. The legacy tree exports serve as decoder selectors only. Binary tree inspection, exact intermediate buffering of invalid prefixes and general encoding options are outside the caller scope. See [checks](../../scripts/testing-library-conformance#character-references) and [measurements](bench/results).
