export interface Response {
  getHeader(name: string): string | number | readonly string[] | undefined;
  setHeader(name: string, value: string): unknown;
}
export function vary(response: Response, fields: string | readonly string[]): void;
export function append(header: string, fields: string | readonly string[]): string;
/** Split nonempty members using HTTP whitespace; does not validate names. */
export function parse(header: string): string[];
/** Validate and join names, preserving their order, case and duplicates. */
export function format(fields: readonly string[]): string;
