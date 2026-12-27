export interface SAXOptions {
  xmlns?: boolean;
  trim?: boolean;
  normalize?: boolean;
}
export interface SAXAttribute {
  name: string;
  value: string;
}
export interface QualifiedAttribute extends SAXAttribute {
  local: string;
  prefix: string;
  uri: string;
}
export interface Binding {
  prefix: string;
  uri: string;
}
export interface Tag {
  name: string;
  attributes: Record<string, string>;
  isSelfClosing: boolean;
}
export interface QualifiedTag extends Binding {
  name: string;
  local: string;
  ns: Record<string, string>;
  attributes: Record<string, QualifiedAttribute>;
  isSelfClosing: boolean;
}
export type StartTag<O extends SAXOptions> = O extends { xmlns: true }
  ? QualifiedTag
  : Tag;
export declare const XML_ENTITIES: Readonly<Record<string, string>>;
export declare const EVENTS: readonly string[];
export declare class SAXParser<const O extends SAXOptions = {}> {
  constructor(strict: true, options?: O);
  readonly strict: true;
  readonly ENTITIES: Record<string, string>;
  readonly line: number;
  readonly column: number;
  readonly position: number;
  error: Error | null;
  onopentagstart?: (tag: { name: string }) => void;
  onopentag?: (tag: StartTag<O>) => void;
  onattribute?: (
    attribute: O extends { xmlns: true } ? QualifiedAttribute : SAXAttribute,
  ) => void;
  onclosetag?: (name: string) => void;
  onopennamespace?: (binding: Binding) => void;
  onclosenamespace?: (binding: Binding) => void;
  ontext?: (text: string) => void;
  onopencdata?: () => void;
  oncdata?: (text: string) => void;
  onclosecdata?: () => void;
  ondoctype?: (text: string) => void;
  oncomment?: (text: string) => void;
  onprocessinginstruction?: (instruction: {
    name: string;
    body: string;
  }) => void;
  onerror?: (error: Error) => void;
  onready?: () => void;
  onend?: () => void;
  write(chunk: string | Uint8Array | null): this;
  close(): this;
  resume(): this;
}
export declare function parser<const O extends SAXOptions = {}>(
  strict: true,
  options?: O,
): SAXParser<O>;
