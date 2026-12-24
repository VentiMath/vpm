/** Select whole graphemes within [start, end) terminal columns. */
declare function sliceAnsi(input: string, start: number, end?: number): string;
export = sliceAnsi;
