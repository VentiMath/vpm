import type { BabelAPI, FlowOptions } from "vbabel-plugin-syntax-flow";
import syntax from "vbabel-plugin-syntax-flow";
export interface Options extends FlowOptions {
  requireDirective?: boolean;
  allowDeclareFields?: boolean;
}
export interface FlowTransform {
  name: "transform-flow-strip-types";
  inherits: typeof syntax;
  visitor: Record<string, Function>;
}
export default function transform<API extends BabelAPI>(
  api: API,
  options?: Options | null,
  directory?: string,
): FlowTransform;
