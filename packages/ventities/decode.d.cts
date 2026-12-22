export declare const DecodingMode: {
  readonly Legacy: 0;
  readonly Strict: 1;
  readonly Attribute: 2;
};
export type DecodingMode = 0 | 1 | 2;
export type Emit = (cp: number, consumed: number) => void;
export interface Errors {
  missingSemicolonAfterCharacterReference(): void;
  absenceOfDigitsInNumericCharacterReference(count: number): void;
  validateNumericCharacterReference(cp: number): void;
}
export declare const htmlDecodeTree: unique symbol,
  xmlDecodeTree: unique symbol;
export declare class EntityDecoder {
  constructor(
    tree: typeof htmlDecodeTree | typeof xmlDecodeTree,
    emit: Emit,
    errors?: Errors,
  );
  startEntity(mode: DecodingMode): void;
  write(input: string, offset: number): number;
  end(): number;
}
export declare class HtmlEntityDecoder extends EntityDecoder {
  constructor(emit: Emit, errors?: Errors);
}
export declare class XmlEntityDecoder extends EntityDecoder {
  constructor(emit: Emit, errors?: Errors);
}
export declare function replaceCodePoint(cp: number): number;
export declare function replaceCodePointXML(cp: number): number;
export declare function decodeHTML(s: string, mode?: DecodingMode): string;
export declare function decodeHTMLAttribute(s: string): string;
export declare function decodeHTMLStrict(s: string): string;
export declare function decodeXML(s: string): string;
