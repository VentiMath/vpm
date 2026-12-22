export interface SaxesOptions {
  xmlns?: boolean;
  fragment?: boolean;
  defaultXMLVersion?: "1.0" | "1.1";
  forceXMLVersion?: boolean;
  fileName?: string;
  additionalNamespaces?: Record<string, string>;
  resolvePrefix?: (prefix: string) => string | undefined;
}
export interface SaxesAttributeNS {
  name: string;
  local: string;
  prefix: string;
  uri: string;
  value: string;
}
export interface SaxesTagNS {
  name: string;
  attributes: Record<string, SaxesAttributeNS>;
  local: string;
  prefix: string;
  uri: string;
  ns: Record<string, string>;
  isSelfClosing: boolean;
}
export interface SaxesTagPlain {
  name: string;
  attributes: Record<string, string>;
  isSelfClosing: boolean;
}
interface EventMap<O> {
  error: Error;
  text: string;
  comment: string;
  cdata: string;
  doctype: string;
  xmldecl: { version: string; standalone?: string; encoding?: string };
  processinginstruction: { target: string; body: string };
  opentagstart: { name: string };
  attribute: { name: string; value: string };
  opentag: O extends { xmlns: true } ? SaxesTagNS : SaxesTagPlain;
  closetag: EventMap<O>["opentag"];
  ready: void;
  end: void;
}
export declare const EVENTS: readonly (keyof EventMap<{}>)[];
export declare class SaxesParser<const O extends SaxesOptions = {}> {
  constructor(opt?: O);
  ENTITIES: Record<string, string>;
  readonly line: number;
  readonly column: number;
  readonly position: number;
  on<K extends keyof EventMap<O>>(
    event: K,
    fn: (value: EventMap<O>[K]) => void,
  ): void;
  off(event: keyof EventMap<O>): void;
  write(input: string | null): this;
  close(): this;
}
