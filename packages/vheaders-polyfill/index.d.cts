type Bag =
  | Record<string, string>
  | [string, string][]
  | { forEach(fn: (value: string, key: string) => void): void };
export declare class Headers {
  constructor(init?: Bag);
  append(name: string, value: string): void;
  set(name: string, value: string): void;
  has(name: string): boolean;
  delete(name: string): void;
  get(name: string): string | null;
  forEach(fn: (value: string, key: string) => void): void;
  getSetCookie(this: { get(name: string): string | null }): string[];
}
export declare function stringToHeaders(source: string): Headers;
