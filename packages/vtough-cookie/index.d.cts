type Address = string | { href: string };
interface Settings {
  http?: boolean;
  ignoreError?: boolean;
  secure?: boolean;
  now?: Date;
  loose?: boolean;
  expire?: boolean;
  allPaths?: boolean;
  sort?: boolean;
  sameSiteContext?: "strict" | "lax" | "none";
}
interface JarOptions {
  looseMode?: boolean;
  rejectPublicSuffixes?: boolean;
  allowSpecialUseDomain?: boolean;
  allowSecureOnLocal?: boolean;
  enforceSecureOriginOnStorage?: boolean;
  prefixSecurity?: "strict" | "silent" | "unsafe-disabled";
}
interface Snapshot extends JarOptions {
  version: string;
  storeType: string;
  cookies: Record<string, unknown>[];
  enableLooseMode: boolean;
}
export declare class MemoryCookieStore {
  readonly synchronous: true;
}
export declare class Cookie {
  constructor(init?: Partial<Cookie>);
  key: string;
  value: string;
  domain: string | null;
  path: string | null;
  secure: boolean;
  httpOnly: boolean;
  expires: Date | "Infinity";
  maxAge: number | null;
  hostOnly: boolean | null;
  creation: Date;
  lastAccessed: Date | null;
  sameSite?: string;
  static parse(input: string, opts?: { loose?: boolean }): Cookie | undefined;
  static fromJSON(value: unknown): Cookie | undefined;
  expiryTime(start?: Date): number;
  clone(): Cookie;
  cookieString(): string;
  toString(): string;
  toJSON(): Record<string, unknown>;
}
export declare class CookieJar {
  readonly store: MemoryCookieStore;
  constructor(store?: MemoryCookieStore | null, options?: JarOptions | boolean);
  setCookieSync(
    input: string | Cookie,
    url: Address,
    options?: Settings,
  ): Cookie | undefined;
  getCookiesSync(url: Address, options?: Settings): Cookie[];
  getCookieStringSync(url: Address, options?: Settings): string;
  getSetCookieStringsSync(url: Address, options?: Settings): string[];
  removeAllCookiesSync(): void;
  serializeSync(): Snapshot;
  toJSON(): Snapshot;
  cloneSync(): CookieJar;
  static deserializeSync(
    value: Snapshot | string,
    store?: MemoryCookieStore,
  ): CookieJar;
  static fromJSON(value: Snapshot | string): CookieJar;
}
export declare const version: string;
export declare const parse: typeof Cookie.parse;
export declare const fromJSON: typeof Cookie.fromJSON;
export declare function defaultPath(path: string): string;
export declare function pathMatch(path: string, prefix: string): boolean;
export declare function canonicalDomain(raw: string): string | null;
export declare function domainMatch(host: string, domain: string): boolean;
export declare function getPublicSuffix(
  domain: string,
  options?: { allowSpecialUseDomain?: boolean },
): string | undefined;
export declare function cookieCompare(a: Cookie, b: Cookie): number;
