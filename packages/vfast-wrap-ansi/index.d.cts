export interface Options {
  hard?: boolean;
  wordWrap?: boolean;
  trim?: boolean;
}
export function wrapAnsi(
  input: string,
  columns: number,
  options?: Options,
): string;
