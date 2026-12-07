/** Generate etag 2 SHA-256/base32 validators; metadata defaults to weak. */
export interface Options { weak?: boolean; }
export interface StatsLike<T extends number | bigint> { ctime: Date; mtime: Date; ino: T; size: T; }
export type FileStats = StatsLike<number> | StatsLike<bigint>;
export interface Metadata { size: number | bigint; mtime: Date; }
export declare function etag(entity: string | ArrayBufferView | Metadata, options?: Options | null): string;
