export declare class URLSearchParams implements Iterable<[string, string]> {
  constructor(
    init?:
      | string
      | Record<string, string>
      | Iterable<readonly [string, string]>,
  );
  readonly size: number;
  append(name: string, value: string): void;
  delete(name: string, value?: string): void;
  entries(): IterableIterator<[string, string]>;
  forEach(
    callback: (value: string, key: string, parent: URLSearchParams) => void,
    thisArg?: unknown,
  ): void;
  get(name: string): string | null;
  getAll(name: string): string[];
  has(name: string, value?: string): boolean;
  keys(): IterableIterator<string>;
  set(name: string, value: string): void;
  sort(): void;
  toString(): string;
  values(): IterableIterator<string>;
  [Symbol.iterator](): IterableIterator<[string, string]>;
}
export declare class URL {
  constructor(input: string | URL, base?: string | URL);
  static canParse(input: string | URL, base?: string | URL): boolean;
  static parse(input: string | URL, base?: string | URL): URL | null;
  href: string;
  readonly origin: string;
  protocol: string;
  username: string;
  password: string;
  host: string;
  hostname: string;
  port: string;
  pathname: string;
  search: string;
  readonly searchParams: URLSearchParams;
  hash: string;
  toString(): string;
  toJSON(): string;
}
export interface URLRecord {
  scheme: string;
  username: string;
  password: string;
  host: number | string | number[] | null;
  port: number | null;
  path: string | string[];
  query: string | null;
  fragment: string | null;
}
export interface ParseOptions {
  baseURL?: URLRecord | null;
}
export declare function parseURL(
  text: string,
  options?: ParseOptions,
): URLRecord | null;
export declare function basicURLParse(
  text: string,
  options?: ParseOptions & {
    url?: URLRecord;
    stateOverride?:
      | "scheme start"
      | "host"
      | "hostname"
      | "port"
      | "path start"
      | "query"
      | "fragment";
  },
): URLRecord | null;
export declare function serializeURL(
  record: URLRecord,
  excludeFragment?: boolean,
): string;
export declare function serializeURLOrigin(record: URLRecord): string;
export declare function serializeHost(
  host: NonNullable<URLRecord["host"]>,
): string;
export declare function serializePath(record: URLRecord): string;
export declare function serializeInteger(n: number): string;
export declare function hasAnOpaquePath(record: URLRecord): boolean;
export declare function cannotHaveAUsernamePasswordPort(
  record: URLRecord,
): boolean;
export declare function setTheUsername(record: URLRecord, text: string): void;
export declare function setThePassword(record: URLRecord, text: string): void;
export declare function percentDecodeBytes(bytes: Uint8Array): Uint8Array;
export declare function percentDecodeString(input: string): Uint8Array;
