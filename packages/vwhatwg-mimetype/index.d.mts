interface Parameters extends Iterable<[string, string]> {
  readonly size: number;
  has(name: string): boolean;
  get(name: string): string | undefined;
  set(name: string, value: string): this;
  delete(name: string): boolean;
  clear(): void;
  entries(): IterableIterator<[string, string]>;
  keys(): IterableIterator<string>;
  values(): IterableIterator<string>;
  forEach(
    callback: (value: string, key: string, parameters: Parameters) => void,
    thisArg?: unknown,
  ): void;
}
declare class MIMEType {
  constructor(input: string);
  static readonly MIMEType: typeof MIMEType;
  static parse(input: string): MIMEType | null;
  type: string;
  subtype: string;
  readonly essence: string;
  readonly parameters: Parameters;
  isHTML(): boolean;
  isXML(): boolean;
  isJavaScript(options?: { prohibitParameters?: boolean }): boolean;
  toString(): string;
}
export { MIMEType };
export default MIMEType;
