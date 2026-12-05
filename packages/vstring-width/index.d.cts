declare function stringWidth(text: string, options?: stringWidth.Options): number;
declare namespace stringWidth {
 interface Options { readonly ambiguousIsNarrow?: boolean; readonly countAnsiEscapeCodes?: boolean; }
}
export = stringWidth;
