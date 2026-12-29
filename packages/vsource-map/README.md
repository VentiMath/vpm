# vsource-map

Synchronous flat source maps for Recast 0.23.12 and source-map-support 0.5.21. Both callers resolve source-map 0.6.1. This implementation shares [VPM's source-map-js engine](../vsource-map-js) for encoding, validation and indexed lookup by generated position.

~~~js
import { SourceMapConsumer, SourceMapGenerator } from "vsource-map";

const map = new SourceMapGenerator({ file: "dist/output.js" });
map.addMapping({
  generated: { line: 1, column: 2 },
  original: { line: 3, column: 0 },
  source: "../input.ts",
});
const trace = new SourceMapConsumer(map.toJSON(), "file:///app/dist/output.js.map");
trace.originalPositionFor({ line: 1, column: 2 });
// { source: "file:///app/input.ts", line: 3, column: 0, name: null }
~~~

The CommonJS and ESM entry points expose both constructors. Lines start at one and columns at zero. Source roots and map URLs resolve without reading source files. The consumer snapshots the input arrays, decodes mappings on first use and supports both lookup biases. Generated-order iteration keeps the source of an unmapped segment null where 0.6.1 can substitute a directory.

The verified scope covers flat version 3 maps, generated-order iteration, embedded text, Recast composition and original-position lookups. Indexed sections, reverse queries, SourceNode, internal subpaths and WebAssembly APIs are outside this scope.

[Caller checks](../../scripts/pirates-conformance#source-map) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
