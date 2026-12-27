export type Value = string | boolean | null;
export interface Settings {
  [key: string]: Value | Value[] | Settings | undefined;
}
export type Scalar = Value | number;
export interface Input {
  [key: string]: Scalar | readonly Scalar[] | Input | undefined;
}
export interface DecodeOptions {
  bracketedArray?: boolean;
}
export interface EncodeOptions extends DecodeOptions {
  whitespace?: boolean;
  align?: boolean;
  section?: string;
  newline?: boolean;
  sort?: boolean;
  platform?: string;
}
export declare function decode(
  source: string,
  options?: DecodeOptions,
): Settings;
export declare function encode(
  input: Input,
  options?: EncodeOptions | string,
): string;
export declare function safe(value: Scalar): string;
export declare function unsafe(raw: string): string;
export { decode as parse, encode as stringify };
