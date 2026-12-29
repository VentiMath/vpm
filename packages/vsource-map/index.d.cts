import {
  SourceMapConsumer as FlatConsumer,
  SourceMapGenerator,
  type RawMap,
} from "vsource-map-js";
export { SourceMapGenerator };
export type { Position, Mapping, Options, RawMap } from "vsource-map-js";
export declare class SourceMapConsumer extends FlatConsumer {
  constructor(input: RawMap | string, mapURL?: string | null);
  static fromSourceMap(generator: SourceMapGenerator): SourceMapConsumer;
  hasContentsOfAllSources(): boolean;
}
