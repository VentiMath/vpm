import type { SourceMapMappings } from "vsourcemap-codec";
export interface SourceMapOptions {
  source?: string;
  file?: string;
  includeContent?: boolean;
  hires?: boolean | "boundary";
}
export interface DecodedSourceMap {
  file?: string;
  sources: string[];
  sourcesContent?: string[];
  names: string[];
  mappings: SourceMapMappings;
}
export class SourceMap {
  constructor(data: DecodedSourceMap);
  version: 3;
  file?: string;
  sources: string[];
  sourcesContent?: string[];
  names: string[];
  mappings: string;
  toString(): string;
  toUrl(): string;
}
export class MagicStringError extends Error {}
export class MagicString {
  constructor(original: string, options?: { filename?: string });
  readonly original: string;
  filename?: string;
  replace(search: string, replacement: string): this;
  replaceAll(search: string, replacement: string): this;
  overwrite(start: number, end: number, text: string): this;
  remove(start: number, end: number): this;
  hasChanged(): boolean;
  toString(): string;
  generateDecodedMap(options?: SourceMapOptions): DecodedSourceMap;
  generateMap(options?: SourceMapOptions): SourceMap;
}
export default MagicString;
