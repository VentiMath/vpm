export type Source = string | Uint8Array;
interface Lookup {
  find(path: string): Element | null;
  findall(path: string): Element[];
  findtext(path: string): string | undefined;
  findtext<T>(path: string, fallback: T): string | T;
}
export interface Element extends Lookup {
  readonly tag: string;
  readonly attrib: Readonly<Record<string, string>>;
  readonly text: string;
  readonly tail: string | null;
  get(name: string): string | undefined;
  get<T>(name: string, fallback: T): string | T;
  keys(): string[];
  items(): [string, string][];
  len(): number;
  getItem(index: number): Element | undefined;
  getchildren(): Element[];
}
export declare class ElementTree {
  constructor(root?: Element);
  getroot(): Element | undefined;
  parse(source: Source): Element;
}
export interface ElementTree extends Lookup {}
export interface ParsedTree extends ElementTree {
  getroot(): Element;
}
export declare function parse(source: Source): ParsedTree;
export declare function XML(source: Source): Element;
