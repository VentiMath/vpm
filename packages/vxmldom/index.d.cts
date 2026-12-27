export interface NodeList<T extends Node = Node> extends ReadonlyArray<T> {
  item(index: number): T | null;
}
export interface Node {
  readonly nodeType: number;
  readonly nodeName: string;
  readonly nodeValue: string | null;
  readonly textContent: string | null;
  readonly childNodes: NodeList;
  readonly parentNode: Document | Element | null;
  readonly ownerDocument: Document | null;
  readonly firstChild: Node | null;
  readonly lastChild: Node | null;
  readonly previousSibling: Node | null;
  readonly nextSibling: Node | null;
  hasChildNodes(): boolean;
}
export interface DocumentType extends Node {
  readonly nodeType: 10;
  readonly name: string;
  readonly publicId: string;
  readonly systemId: string;
}
export interface Element extends Node {
  readonly nodeType: 1;
  readonly tagName: string;
  readonly localName: string;
  readonly prefix: string | null;
  readonly namespaceURI: string | null;
  readonly textContent: string;
  hasAttribute(name: string): boolean;
  getAttribute(name: string): string | null;
  getElementsByTagName(name: string): NodeList<Element>;
}
export interface Document extends Node {
  readonly nodeType: 9;
  readonly documentElement: Element;
  readonly doctype: DocumentType | null;
  getElementsByTagName(name: string): NodeList<Element>;
}
export declare class DOMParser {
  constructor(options?: { normalizeLineEndings?: (source: string) => string });
  parseFromString(
    source: string,
    mime?: "text/xml" | "application/xml",
  ): Document;
}
