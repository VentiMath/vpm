export interface Attribute {
  name: string;
  value: string;
  namespace?: string;
  prefix?: string;
}
export interface Span {
  startLine: number;
  startCol: number;
  startOffset: number;
  endLine: number;
  endCol: number;
  endOffset: number;
}
export interface Location extends Span {
  startTag?: Span;
  endTag?: Span;
  attrs?: Record<string, Span>;
}
export interface Node {
  nodeName: string;
  sourceCodeLocation?: Location | null;
  parentNode?: Parent | null;
}
export interface Parent extends Node {
  childNodes: Child[];
}
export interface Element extends Parent {
  tagName: string;
  namespaceURI: string;
  attrs: Attribute[];
  content?: DocumentFragment;
}
export interface Document extends Parent {
  nodeName: "#document";
  mode: string;
}
export interface DocumentFragment extends Parent {
  nodeName: "#document-fragment";
}
export type Child =
  | Element
  | (Node & { nodeName: "#text"; value: string })
  | (Node & { nodeName: "#comment"; data: string })
  | (Node & {
      nodeName: "#documentType";
      name: string;
      publicId: string;
      systemId: string;
    });
export interface Options {
  sourceCodeLocationInfo?: boolean;
  scriptingEnabled?: boolean;
  treeAdapter?: typeof defaultTreeAdapter;
}
export const defaultTreeAdapter: {
  createDocument(): Document;
  createDocumentFragment(): DocumentFragment;
  createElement(name: string, namespace: string, attrs: Attribute[]): Element;
  createCommentNode(text: string): Child;
  getChildNodes(parent: Parent): Child[];
  getParentNode(node: Node): Parent | null | undefined;
  getAttrList(element: Element): Attribute[];
  getTagName(element: Element): string;
  getNamespaceURI(element: Element): string;
  appendChild(parent: Parent, node: Child): void;
  insertText(parent: Parent, text: string): void;
  isElementNode(node: Node): node is Element;
};
export function parse(input: string, options?: Options): Document;
export function parseFragment(
  input: string,
  options?: Options,
): DocumentFragment;
export function parseFragment(
  context: Element | null,
  input: string,
  options?: Options,
): DocumentFragment;
export function serialize(node: Parent, options?: Options): string;
export function serializeOuter(node: Child, options?: Options): string;
