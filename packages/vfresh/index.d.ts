/** Lowercase HTTP fields, including Node headers/headersDistinct values. */
export type HeaderValue = string | readonly string[] | number | null | undefined;
export type Headers = Readonly<Record<string, HeaderValue>>;
export interface FreshHeaders { 'if-none-match'?: HeaderValue; 'if-modified-since'?: HeaderValue; }
export interface PreconditionHeaders { 'if-match'?: HeaderValue; 'if-unmodified-since'?: HeaderValue; }
export interface RangeHeaders { 'if-range'?: HeaderValue; }
export interface Response { getHeader(name: string): HeaderValue; }
export interface AllowsRangeOptions { lastModifiedIsStrong?: boolean; }
/** Check validators for a potential 304; method/status/cache-policy eligibility belongs to the caller. */
export declare function fresh(headers: FreshHeaders | Headers, res: Response): boolean;
/** Evaluate GET/HEAD preconditions for a potential 412. */
export declare function preconditionFailed(headers: PreconditionHeaders | Headers, res: Response): boolean;
/** If-Range needs a strong matching tag or caller-certified strong modification date. */
export declare function allowsRange(headers: RangeHeaders | Headers, res: Response, options?: AllowsRangeOptions): boolean;
