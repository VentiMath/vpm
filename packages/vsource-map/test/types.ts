import maps = require("vsource-map");
const generator = new maps.SourceMapGenerator({ file: "out.js" });
generator.addMapping({ generated: { line: 1, column: 2 } });
const consumer = maps.SourceMapConsumer.fromSourceMap(generator);
const text: string | null = consumer.sourceContentFor("input.ts", true);
consumer.eachMapping((row: maps.Mapping) => row.source);
// @ts-expect-error Columns are required.
consumer.originalPositionFor({ line: 1 });
// @ts-expect-error An unmapped segment has no source.
const source: string = consumer.originalPositionFor({
  line: 1,
  column: 2,
}).source;
