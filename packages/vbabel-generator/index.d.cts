export interface SyntaxNode {
  type: string;
}
export interface GeneratorOptions {
  comments?: boolean;
  shouldPrintComment?: (value: string) => boolean;
  compact?: boolean;
  sourceMaps?: boolean;
  sourceFileName?: string;
  sourceRoot?: string;
  filename?: string;
  inputSourceMap?: string | object;
}
export interface SourceMap<M> {
  version: 3;
  names: readonly string[];
  sources: readonly (string | null)[];
  sourcesContent: readonly (string | null)[];
  sourceRoot?: string;
  mappings: M;
}
export interface Position {
  line: number;
  column: number;
}
export interface Mapping {
  generated: Position;
  original?: Position | null;
  source?: string | null;
  name?: string | null;
}
export interface GeneratorResult {
  code: string;
  map: SourceMap<string> | null;
  decodedMap:
    | SourceMap<readonly (readonly (readonly number[])[])[]>
    | undefined;
  rawMappings: Mapping[] | undefined;
}
export function generate<N extends SyntaxNode>(
  ast: N,
  options?: GeneratorOptions,
  source?: string | Record<string, string>,
): GeneratorResult;
export default generate;
