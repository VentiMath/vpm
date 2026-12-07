/** Current statuses 3 reason phrases, with immutable VPM tables. */
export declare const message: Readonly<Partial<Record<number, string>>>;
export declare const codes: readonly number[];
export declare function isEmpty(code: number): boolean;
export declare function isRedirect(code: number): boolean;
export declare function isRetry(code: number): boolean;
