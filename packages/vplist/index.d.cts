type Value<N> =
  | string
  | N
  | boolean
  | Date
  | Uint8Array
  | Value<N>[]
  | { [key: string]: Value<N> }
  | null;
export type PlistValue = Value<number | bigint>;
export type PlistValueWithoutBigInt = Value<number>;
export type PlistValueWithBigInt = PlistValue;
export interface ParseOptions {
  bigint?: boolean;
}
export interface BuildOptions {
  headless?: boolean;
  pretty?: boolean;
  indent?: string;
  newline?: string;
  offset?: number;
  allowEmpty?: boolean;
  dateMilliseconds?: boolean;
  invalidCharReplacement?: string;
}
export function parse(
  xml: string | Uint8Array | ArrayBuffer,
  options: { bigint: false },
): PlistValueWithoutBigInt;
export function parse(
  xml: string | Uint8Array | ArrayBuffer,
  options?: ParseOptions,
): PlistValue;
export function build(
  value: PlistValue | ArrayBuffer,
  options?: BuildOptions,
): string;
