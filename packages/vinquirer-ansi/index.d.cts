export declare const cursorLeft: string, cursorHide: string, cursorShow: string;
export declare function cursorUp(rows?: number): string;
export declare function cursorDown(rows?: number): string;
/** Both coordinates start at zero. Omit row to stay on the current line. */
export declare function cursorTo(column: number, row?: number): string;
/** Includes the current line. Up to one million lines. */
export declare function eraseLines(lines: number): string;
