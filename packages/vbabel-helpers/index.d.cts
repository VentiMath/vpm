export interface Node {
  type: string;
  [field: string]: unknown;
}
export interface Program extends Node {
  type: "Program";
  body: Node[];
}
export interface Helper {
  nodes: Node[];
  globals: string[];
}
export type Dependency = (name: string) => Node;
export type Adjust = (
  program: Program,
  exportName: string,
  mapExportBindingAssignments: (fn: (node: Node) => Node) => void,
) => void;
export declare const list: readonly string[];
export declare function get(
  name: string,
  getDependency?: Dependency,
  bindingName?: string,
  localBindings?: readonly string[],
  adjustAst?: Adjust,
): Helper;
export declare function getDependencies(name: string): readonly string[];
export declare function isInternal(name: string): false | undefined;
export declare function minVersion(name: string): string;
export default get;
