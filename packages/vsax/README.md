# vsax

Strict XML callbacks for the mobile build tools. This package adapts
[vsaxes](../vsaxes) for xml2js 0.6.2 and elementtree 0.1.7. The comparison
versions are sax 2.0.1 and the installed 1.5.0 and 1.1.4.

```js
import { parser } from "vsax";

const reader = parser(true);
reader.onopentag = tag => console.log(tag.name, tag.attributes);
reader.onclosetag = name => console.log(name);
reader.write('<config name="Example">').write('</config>').close();
```

Use `parser(true, options)` or `new SAXParser(true, options)`. Input can
be text or UTF-8 byte chunks. Assign callbacks for opening and closing
tags, attributes, text, comments, CDATA, instructions, doctype, errors and
completion. Set `xmlns` to resolve namespaces. Text can be trimmed or
whitespace-normalized. The default preserves text except for XML newline
normalization. The XML declaration callback uses canonical spacing and
double quotes. The event parser buffers an unfinished token across writes.

Both installed controls silently discard the second of two identically
named attributes. Like 2.0.1, vsax reports the error. It stops parsing
that document. The `resume()` call made by xml2js acknowledges the error
and allows the caller to close the parser and begin a fresh document.
There is no successful end event for a failed document.

Loose HTML mode, streams, async iterator helpers, arbitrary DTD expansion,
exact error locations and continuing within a malformed document are
outside this scope.

[Caller checks](../../scripts/sax-conformance) · [Measurements](bench/results)
