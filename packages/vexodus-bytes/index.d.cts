export type Bytes = ArrayBufferLike | ArrayBufferView;
export declare function getBOMEncoding(
  input: Bytes,
): "utf-8" | "utf-16le" | "utf-16be" | null;
export declare function labelToName(label: string): string | null;
export declare function normalizeEncoding(label: string): string | null;
export declare function legacyHookDecode(input: Bytes, label?: string): string;
export declare class TextEncoder {
  readonly encoding: "utf-8";
  encode(input?: string): Uint8Array<ArrayBuffer>;
  encodeInto(
    input: string,
    destination: Uint8Array,
  ): { read: number; written: number };
}
export declare class TextDecoder {
  constructor(
    label?: string,
    options?: { fatal?: boolean; ignoreBOM?: boolean },
  );
  readonly encoding: string;
  readonly fatal: boolean;
  readonly ignoreBOM: boolean;
  decode(input?: Bytes, options?: { stream?: boolean }): string;
}
