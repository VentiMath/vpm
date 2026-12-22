declare namespace indentString {
  interface Options {
    readonly indent?: string;
    readonly includeEmptyLines?: boolean;
  }
}
declare function indentString(
  text: string,
  count?: number,
  options?: indentString.Options,
): string;
export = indentString;
