export type XmlInput = string | Uint8Array;
export type ParseCallback<T = unknown> = (
  error: Error | null,
  value?: T,
) => void;
export interface ParserOptions {
  strict?: true;
  attrkey?: string;
  charkey?: string;
  childkey?: string;
  explicitCharkey?: boolean;
  trim?: boolean;
  normalize?: boolean;
  explicitRoot?: boolean;
  explicitArray?: boolean;
  explicitChildren?: boolean;
  preserveChildrenOrder?: boolean;
  ignoreAttrs?: boolean;
  xmlns?: boolean;
  emptyTag?: string | null | (() => unknown);
  async?: boolean;
  chunkSize?: number;
}
export interface BuilderOptions {
  rootName?: string;
  headless?: boolean;
  explicitRoot?: boolean;
  attrkey?: string;
  charkey?: string;
  cdata?: boolean;
  renderOpts?: {
    pretty?: boolean;
    indent?: string;
    newline?: string;
    offset?: number;
    allowEmpty?: boolean;
  };
  xmldec?: { version?: "1.0"; encoding?: string; standalone?: boolean };
  doctype?: { pubID?: string; sysID: string };
}
export declare class Parser {
  constructor(options?: ParserOptions);
  parseString<T = unknown>(source: XmlInput, callback?: ParseCallback<T>): void;
  parseStringPromise<T = unknown>(source: XmlInput): Promise<T>;
  on(event: "end", callback: (result: unknown) => void): this;
  on(event: "error", callback: (error: Error) => void): this;
}
export declare class Builder {
  constructor(options?: BuilderOptions);
  buildObject(value: unknown): string;
}
export declare function parseString<T = unknown>(
  source: XmlInput,
  callback: ParseCallback<T>,
): void;
export declare function parseString<T = unknown>(
  source: XmlInput,
  options: ParserOptions,
  callback: ParseCallback<T>,
): void;
export declare function parseStringPromise<T = unknown>(
  source: XmlInput,
  options?: ParserOptions,
): Promise<T>;
