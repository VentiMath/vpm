import maps, {
  SourceMapGenerator,
  SourceMapConsumer,
  type RawMap,
} from "vsource-map";
const raw: RawMap = new SourceMapGenerator().toJSON();
const all: boolean = new SourceMapConsumer(
  raw,
  "file:///src/out.js.map",
).hasContentsOfAllSources();
const c: SourceMapConsumer = new maps.SourceMapConsumer(raw);
