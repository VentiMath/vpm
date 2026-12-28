import type {
  BabelAPI,
  TypeScriptOptions,
} from "vbabel-plugin-syntax-typescript";
import syntax from "vbabel-plugin-syntax-typescript";
export interface Options extends TypeScriptOptions {
  onlyRemoveTypeImports?: boolean;
  allowDeclareFields?: boolean;
  jsxPragma?: string;
  jsxPragmaFrag?: string;
}
export interface TransformAPI extends BabelAPI {
  readonly types: object;
}
export interface TypeScriptTransform {
  name: "transform-typescript";
  inherits: typeof syntax;
  visitor: Record<string, Function>;
}
export default function plugin<API extends TransformAPI>(
  api: API,
  options?: Options | null,
  directory?: string,
): TypeScriptTransform;
